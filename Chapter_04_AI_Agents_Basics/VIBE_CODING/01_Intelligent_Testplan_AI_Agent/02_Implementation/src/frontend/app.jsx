const { useState, useEffect } = React;

function App() {
  // Ticket Input & Generation State
  const [ticketId, setTicketId] = useState('SAM1-1');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState(null);
  const [testPlan, setTestPlan] = useState('');
  const [issueMeta, setIssueMeta] = useState(null);
  const [engineInfo, setEngineInfo] = useState(null);
  const [rawView, setRawView] = useState(false);
  const [copied, setCopied] = useState(false);

  // Settings State
  const [config, setConfig] = useState({
    jiraBaseUrl: '',
    jiraEmail: '',
    isJiraTokenSet: false,
    jiraTokenMasked: '',
    isGroqKeySet: false,
    groqKeyMasked: '',
    ollamaUrl: 'http://localhost:11434',
    ollamaModel: 'llama3.2:latest',
    groqModel: 'llama-3.3-70b-versatile',
    selectedLlm: 'groq',
  });

  const [formSettings, setFormSettings] = useState({
    jiraBaseUrl: '',
    jiraEmail: '',
    jiraToken: '',
    groqApiKey: '',
    ollamaUrl: 'http://localhost:11434',
    ollamaModel: 'llama3.2:latest',
    groqModel: 'llama-3.3-70b-versatile',
    selectedLlm: 'groq',
  });

  // Paste .env raw content state
  const [rawEnvInput, setRawEnvInput] = useState('');
  const [showEnvPaste, setShowEnvPaste] = useState(false);
  const [envParseMessage, setEnvParseMessage] = useState(null);

  const [jiraTest, setJiraTest] = useState({ loading: false, result: null, error: null });
  const [llmTest, setLlmTest] = useState({ loading: false, result: null, error: null });
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState('split'); // 'split' | 'main' | 'settings'

  // Fetch initial config on mount
  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const data = await res.json();
        setConfig(data);
        setFormSettings({
          jiraBaseUrl: data.jiraBaseUrl || '',
          jiraEmail: data.jiraEmail || '',
          jiraToken: data.isJiraTokenSet ? data.jiraTokenMasked : '',
          groqApiKey: data.isGroqKeySet ? data.groqKeyMasked : '',
          ollamaUrl: data.ollamaUrl || 'http://localhost:11434',
          ollamaModel: data.ollamaModel || 'llama3.2:latest',
          groqModel: data.groqModel || 'llama-3.3-70b-versatile',
          selectedLlm: data.selectedLlm || 'groq',
        });
      }
    } catch (err) {
      console.error('Failed to load initial config:', err);
    }
  };

  // Parse and Apply pasted .env
  const handleApplyEnv = () => {
    if (!rawEnvInput.trim()) return;

    const lines = rawEnvInput.split('\n');
    const updated = { ...formSettings };
    let parsedCount = 0;

    for (let line of lines) {
      line = line.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) continue;
      const key = line.slice(0, eqIdx).trim().toUpperCase();
      const val = line.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');

      if (key === 'JIRA_BASE_URL') { updated.jiraBaseUrl = val; parsedCount++; }
      if (key === 'JIRA_EMAIL') { updated.jiraEmail = val; parsedCount++; }
      if (key === 'JIRA_TOKEN') { updated.jiraToken = val; parsedCount++; }
      if (key === 'GROQ_API_KEY') { updated.groqApiKey = val; updated.selectedLlm = 'groq'; parsedCount++; }
      if (key === 'OLLAMA_BASE_URL') { updated.ollamaUrl = val; parsedCount++; }
      if (key === 'OLLAMA_MODEL') { updated.ollamaModel = val; parsedCount++; }
      if (key === 'GROQ_MODEL') { updated.groqModel = val; parsedCount++; }
    }

    setFormSettings(updated);
    setEnvParseMessage(`✓ Successfully parsed ${parsedCount} configuration variables.`);
    setTimeout(() => setEnvParseMessage(null), 4000);

    // Auto-save parsed values to backend
    fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    }).then(() => fetchConfig());
  };

  // Test Jira Connection
  const handleTestJira = async () => {
    setJiraTest({ loading: true, result: null, error: null });
    try {
      const res = await fetch('/api/test-jira', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jiraBaseUrl: formSettings.jiraBaseUrl,
          jiraEmail: formSettings.jiraEmail,
          jiraToken: formSettings.jiraToken,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setJiraTest({ loading: false, result: data.message, error: null });
      } else {
        setJiraTest({ loading: false, result: null, error: data.message || 'Connection failed' });
      }
    } catch (err) {
      setJiraTest({ loading: false, result: null, error: err.message });
    }
  };

  // Test LLM Connection (Local Ollama or Groq)
  const handleTestLLM = async (provider) => {
    setLlmTest({ loading: true, result: null, error: null });
    try {
      const res = await fetch('/api/test-llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: provider || formSettings.selectedLlm,
          ollamaUrl: formSettings.ollamaUrl,
          ollamaModel: formSettings.ollamaModel,
          groqApiKey: formSettings.groqApiKey,
          groqModel: formSettings.groqModel,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLlmTest({ loading: false, result: data.message, error: null });
      } else {
        setLlmTest({ loading: false, result: null, error: data.message || 'LLM connection failed' });
      }
    } catch (err) {
      setLlmTest({ loading: false, result: null, error: err.message });
    }
  };

  // Save Settings
  const handleSaveSettings = async (e) => {
    if (e) e.preventDefault();
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formSettings),
      });
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
        fetchConfig();
      }
    } catch (err) {
      alert('Error saving settings: ' + err.message);
    }
  };

  // Generate Test Plan
  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    if (!ticketId.trim()) return;

    setIsGenerating(true);
    setGenerationError(null);
    setTestPlan('');
    setIssueMeta(null);
    setEngineInfo(null);

    try {
      const res = await fetch('/api/generate-test-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issueKey: ticketId.trim(),
          provider: formSettings.selectedLlm,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setTestPlan(data.testPlan);
        setIssueMeta(data.issue);
        setEngineInfo({ engine: data.engine, model: data.model });
      } else {
        setGenerationError(data.error || 'Failed to generate test plan.');
      }
    } catch (err) {
      setGenerationError(`Network error: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  // Copy to clipboard
  const handleCopy = () => {
    if (!testPlan) return;
    navigator.clipboard.writeText(testPlan);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Download markdown
  const handleDownload = () => {
    if (!testPlan) return;
    const blob = new Blob([testPlan], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TestPlan-${issueMeta?.key || ticketId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
      {/* App Header */}
      <header className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b-2 border-slate-300">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">📋</span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Intelligent Test Plan AI Agent
            </h1>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Automated Jira requirements extraction & structured RICE-POT QA test plan generation
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-2 bg-slate-200 p-1 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setActiveTab('split')}
            className={`px-3 py-1.5 rounded-lg transition ${activeTab === 'split' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Split View
          </button>
          <button
            onClick={() => setActiveTab('main')}
            className={`px-3 py-1.5 rounded-lg transition ${activeTab === 'main' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Main Page
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-3 py-1.5 rounded-lg transition ${activeTab === 'settings' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Settings
          </button>
        </div>
      </header>

      {/* Main Grid */}
      <div className={`grid gap-6 ${activeTab === 'split' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'}`}>
        
        {/* ===================== LEFT: MAIN PAGE ===================== */}
        {(activeTab === 'split' || activeTab === 'main') && (
          <section className={`${activeTab === 'split' ? 'lg:col-span-7' : 'w-full'} sketch-card p-6 flex flex-col justify-between min-h-[620px]`}>
            <div>
              {/* Card Header matching mockup */}
              <div className="flex items-center justify-between border-b-2 border-slate-200 pb-3 mb-4">
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-blue-600"></span>
                  Main page
                </h2>
                {testPlan && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setRawView(!rawView)}
                      className="px-2.5 py-1 text-xs font-medium rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-300"
                    >
                      {rawView ? 'Rendered View' : 'Raw Markdown'}
                    </button>
                    <button
                      onClick={handleCopy}
                      className="px-2.5 py-1 text-xs font-medium rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-300"
                    >
                      {copied ? '✓ Copied' : 'Copy'}
                    </button>
                    <button
                      onClick={handleDownload}
                      className="px-2.5 py-1 text-xs font-medium rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
                    >
                      Export .md
                    </button>
                  </div>
                )}
              </div>

              {/* Subheader / metadata if generated */}
              {issueMeta && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg flex flex-wrap items-center justify-between text-xs gap-2">
                  <div>
                    <span className="font-bold text-blue-900 mr-2">{issueMeta.key}</span>
                    <span className="text-blue-800">{issueMeta.summary}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="bg-blue-200 text-blue-900 px-2 py-0.5 rounded font-mono">
                      Type: {issueMeta.issueType}
                    </span>
                    <span className="bg-slate-200 text-slate-800 px-2 py-0.5 rounded font-mono">
                      Engine: {engineInfo?.engine} ({engineInfo?.model})
                    </span>
                  </div>
                </div>
              )}

              {/* Error Alert */}
              {generationError && (
                <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 rounded-r-lg text-sm text-red-700 flex items-start gap-2">
                  <span className="text-base font-bold">⚠️</span>
                  <div>
                    <p className="font-semibold">Error processing request:</p>
                    <p className="mt-0.5">{generationError}</p>
                  </div>
                </div>
              )}

              {/* Central Output Box: "Reply with Test Plan" */}
              <div className="sketch-card-sub p-4 min-h-[380px] max-h-[520px] overflow-y-auto bg-white border-2 border-slate-300">
                {isGenerating ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center p-6 space-y-4">
                    <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    <div className="font-medium text-slate-700">Connecting to Jira and generating test plan...</div>
                    <p className="text-xs text-slate-500 max-w-sm">
                      Retrieving requirements, scope, descriptions, and mapping to QA test plan template.
                    </p>
                  </div>
                ) : testPlan ? (
                  rawView ? (
                    <pre className="text-xs font-mono whitespace-pre-wrap p-2 text-slate-800 bg-slate-50 rounded">
                      {testPlan}
                    </pre>
                  ) : (
                    <div
                      className="markdown-body"
                      dangerouslySetInnerHTML={{ __html: marked.parse(testPlan) }}
                    />
                  )
                ) : (
                  <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-slate-400">
                    <div className="text-4xl mb-2">📄</div>
                    <div className="text-base font-semibold text-slate-600">Reply with Test Plan</div>
                    <p className="text-sm mt-1 max-w-sm">
                      Enter a Jira ticket ID below and submit. The generated structured test plan will appear here.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Box: "Prompt (JIRA Ticket)" matching mockup */}
            <div className="mt-5 pt-4 border-t-2 border-slate-200">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Prompt (JIRA Ticket)
              </label>

              <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={ticketId}
                  onChange={(e) => setTicketId(e.target.value)}
                  placeholder="e.g. SAM1-1, SAM1-2, KAN-1"
                  disabled={isGenerating}
                  className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border-2 border-slate-400 focus:outline-none focus:border-blue-600 font-mono"
                />
                <button
                  type="submit"
                  disabled={isGenerating || !ticketId.trim()}
                  className="sketch-btn px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-semibold rounded-lg text-sm flex items-center justify-center gap-2"
                >
                  {isGenerating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Generating...
                    </>
                  ) : (
                    'Generate Test Plan'
                  )}
                </button>
              </form>

              {/* Sample Ticket Suggestions */}
              <div className="flex items-center gap-2 mt-2.5 text-xs text-slate-500">
                <span>Quick select:</span>
                <button
                  type="button"
                  onClick={() => setTicketId('SAM1-1')}
                  className="px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 font-mono text-slate-700"
                >
                  SAM1-1 (User Auth)
                </button>
                <button
                  type="button"
                  onClick={() => setTicketId('SAM1-2')}
                  className="px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 font-mono text-slate-700"
                >
                  SAM1-2 (Market Analysis)
                </button>
                <button
                  type="button"
                  onClick={() => setTicketId('KAN-1')}
                  className="px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 font-mono text-slate-700"
                >
                  KAN-1
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ===================== RIGHT: SETTINGS ===================== */}
        {(activeTab === 'split' || activeTab === 'settings') && (
          <section className={`${activeTab === 'split' ? 'lg:col-span-5' : 'w-full'} sketch-card p-6 flex flex-col justify-between min-h-[620px]`}>
            <div>
              {/* Header */}
              <div className="flex items-center justify-between border-b-2 border-slate-200 pb-3 mb-4">
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-600"></span>
                  Settings
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowEnvPaste(!showEnvPaste)}
                    className="px-2.5 py-1 text-xs font-semibold rounded bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-300"
                  >
                    {showEnvPaste ? 'Hide .env Input' : '📄 Enter .env File'}
                  </button>
                  {saveSuccess && (
                    <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-2 py-1 rounded">
                      ✓ Saved
                    </span>
                  )}
                </div>
              </div>

              {/* Paste .env box if toggled */}
              {showEnvPaste && (
                <div className="mb-4 p-3 bg-purple-50 border-2 border-purple-300 rounded-lg text-xs">
                  <div className="font-bold text-purple-900 mb-1 flex items-center justify-between">
                    <span>Paste .env File Content</span>
                    <span className="text-[10px] text-purple-600 font-normal">JIRA_URL, JIRA_EMAIL, JIRA_TOKEN, GROQ_API_KEY</span>
                  </div>
                  <textarea
                    rows={4}
                    value={rawEnvInput}
                    onChange={(e) => setRawEnvInput(e.target.value)}
                    placeholder="JIRA_BASE_URL=https://...\nJIRA_EMAIL=...\nJIRA_TOKEN=...\nGROQ_API_KEY=..."
                    className="w-full p-2 border border-purple-200 rounded font-mono text-xs bg-white focus:outline-none focus:border-purple-500"
                  />
                  <div className="flex items-center justify-between mt-2">
                    <button
                      type="button"
                      onClick={handleApplyEnv}
                      className="sketch-btn px-3 py-1 bg-purple-700 hover:bg-purple-800 text-white font-semibold rounded text-xs"
                    >
                      Apply & Save .env
                    </button>
                    {envParseMessage && (
                      <span className="text-purple-800 font-medium">{envParseMessage}</span>
                    )}
                  </div>
                </div>
              )}

              {/* 1. JIRA Connection Box matching mockup */}
              <div className="sketch-card-sub p-4 mb-5 border-2 border-slate-300">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                    <span>🔗</span> JIRA Connection
                  </h3>
                  <span className="text-xs text-slate-500">Token, Email, URL</span>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div>
                    <label className="block text-slate-600 font-medium mb-1">Jira Base URL</label>
                    <input
                      type="text"
                      value={formSettings.jiraBaseUrl}
                      onChange={(e) => setFormSettings({ ...formSettings, jiraBaseUrl: e.target.value })}
                      placeholder="https://your-domain.atlassian.net"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 font-medium mb-1">Email ID</label>
                    <input
                      type="email"
                      value={formSettings.jiraEmail}
                      onChange={(e) => setFormSettings({ ...formSettings, jiraEmail: e.target.value })}
                      placeholder="user@example.com"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 font-medium mb-1">API Token</label>
                    <input
                      type="password"
                      value={formSettings.jiraToken}
                      onChange={(e) => setFormSettings({ ...formSettings, jiraToken: e.target.value })}
                      placeholder={config.isJiraTokenSet ? 'Token configured' : 'Enter Jira API token'}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {/* Jira Test Connection Button & Status */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleTestJira}
                      disabled={jiraTest.loading}
                      className="sketch-btn w-full py-1.5 px-3 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-400 text-white rounded text-xs font-semibold flex items-center justify-center gap-2"
                    >
                      {jiraTest.loading ? 'Testing Jira...' : 'Test Connection'}
                    </button>

                    {jiraTest.result && (
                      <div className="mt-2 p-2 bg-emerald-50 border border-emerald-300 rounded text-emerald-800 text-xs">
                        ✓ {jiraTest.result}
                      </div>
                    )}
                    {jiraTest.error && (
                      <div className="mt-2 p-2 bg-red-50 border border-red-300 rounded text-red-800 text-xs">
                        ✗ {jiraTest.error}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 2. LLM Configration Box matching mockup */}
              <div className="sketch-card-sub p-4 border-2 border-slate-300">
                <div className="mb-2">
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                    <span>🤖</span> LLM Configration
                  </h3>
                  <p className="text-xs text-slate-500">1. Ollama Connection &nbsp;|&nbsp; 2. Groq.com (api Key)</p>
                </div>

                {/* Radio selection */}
                <div className="grid grid-cols-2 gap-2 my-2.5">
                  <label
                    className={`flex items-center gap-2 p-2 rounded border cursor-pointer text-xs ${
                      formSettings.selectedLlm === 'groq' ? 'border-blue-600 bg-blue-50 font-semibold' : 'border-slate-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="llmProvider"
                      value="groq"
                      checked={formSettings.selectedLlm === 'groq'}
                      onChange={() => setFormSettings({ ...formSettings, selectedLlm: 'groq' })}
                    />
                    <span>2. Groq.com (Cloud)</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 p-2 rounded border cursor-pointer text-xs ${
                      formSettings.selectedLlm === 'ollama' ? 'border-blue-600 bg-blue-50 font-semibold' : 'border-slate-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="llmProvider"
                      value="ollama"
                      checked={formSettings.selectedLlm === 'ollama'}
                      onChange={() => setFormSettings({ ...formSettings, selectedLlm: 'ollama' })}
                    />
                    <span>1. Ollama (Local)</span>
                  </label>
                </div>

                {/* Conditional Provider Settings */}
                <div className="space-y-2 text-xs">
                  {formSettings.selectedLlm === 'groq' ? (
                    <>
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Groq API Key</label>
                        <input
                          type="password"
                          value={formSettings.groqApiKey}
                          onChange={(e) => setFormSettings({ ...formSettings, groqApiKey: e.target.value })}
                          placeholder={config.isGroqKeySet ? 'Configured in app' : 'gsk_...'}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono text-xs focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Groq Model</label>
                        <input
                          type="text"
                          value={formSettings.groqModel}
                          onChange={(e) => setFormSettings({ ...formSettings, groqModel: e.target.value })}
                          placeholder="llama-3.3-70b-versatile"
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono text-xs focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Ollama URL</label>
                        <input
                          type="text"
                          value={formSettings.ollamaUrl}
                          onChange={(e) => setFormSettings({ ...formSettings, ollamaUrl: e.target.value })}
                          placeholder="http://localhost:11434"
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono text-xs focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Model Name</label>
                        <input
                          type="text"
                          value={formSettings.ollamaModel}
                          onChange={(e) => setFormSettings({ ...formSettings, ollamaModel: e.target.value })}
                          placeholder="llama3.2:latest, gemma3:1b"
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono text-xs focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </>
                  )}

                  {/* Buttons */}
                  <div className="pt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleTestLLM('groq')}
                      disabled={llmTest.loading}
                      className="sketch-btn flex-1 py-1.5 px-2 bg-slate-100 hover:bg-slate-200 border border-slate-400 text-slate-800 rounded text-xs font-medium"
                    >
                      {llmTest.loading && formSettings.selectedLlm === 'groq' ? 'Testing...' : 'Test Groq.com'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTestLLM('ollama')}
                      disabled={llmTest.loading}
                      className="sketch-btn flex-1 py-1.5 px-2 bg-slate-100 hover:bg-slate-200 border border-slate-400 text-slate-800 rounded text-xs font-medium"
                    >
                      {llmTest.loading && formSettings.selectedLlm === 'ollama' ? 'Testing...' : 'Test Local LLM'}
                    </button>
                  </div>

                  {llmTest.result && (
                    <div className="mt-2 p-2 bg-emerald-50 border border-emerald-300 rounded text-emerald-800 text-xs">
                      ✓ {llmTest.result}
                    </div>
                  )}
                  {llmTest.error && (
                    <div className="mt-2 p-2 bg-amber-50 border border-amber-300 rounded text-amber-800 text-xs">
                      ⚠️ {llmTest.error} (Deterministic QA plan engine will be used as fallback)
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Save Settings button */}
            <div className="mt-4 pt-3 border-t-2 border-slate-200">
              <button
                type="button"
                onClick={handleSaveSettings}
                className="sketch-btn w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold"
              >
                Save Settings
              </button>
            </div>
          </section>
        )}

      </div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
