const { useState, useEffect } = React;

const SAMPLE_PRESETS = [
  {
    name: "Sample 1: Login Authentication (Plan Spec)",
    text: "A registered user should be able to log in using valid email and password credentials. The application should display an appropriate validation message when invalid credentials are entered. Missing fields should be validated."
  },
  {
    name: "Sample 2: E-Commerce Cart & Checkout",
    text: "User can add items to cart, modify quantity, and apply promo code DISCOUNT10 for 10% discount. System must calculate subtotal, VAT (10%), and shipping accurately before placing an order."
  },
  {
    name: "Sample 3: Payment Gateway REST API",
    text: "POST /v2/charges must process valid charge requests and return 201 Created with transaction ID. Duplicate Idempotency-Key within 24 hours must return the cached transaction response without double-charging."
  }
];

function App() {
  const [requirements, setRequirements] = useState(SAMPLE_PRESETS[0].text);
  const [testType, setTestType] = useState("All");
  const [priority, setPriority] = useState("All");
  const [count, setCount] = useState(5);

  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState(null);
  const [viewMode, setViewMode] = useState("rendered"); // 'rendered' or 'raw'
  const [notification, setNotification] = useState(null);

  // Settings & Env Modal
  const [showSettings, setShowSettings] = useState(false);
  const [rawEnvText, setRawEnvText] = useState('');
  const [config, setConfig] = useState({});
  const [testingGroq, setTestingGroq] = useState(false);
  const [testingJira, setTestingJira] = useState(false);

  // Jira Creation Modal
  const [showJiraModal, setShowJiraModal] = useState(false);
  const [jiraProjects, setJiraProjects] = useState([]);
  const [jiraProjectKey, setJiraProjectKey] = useState("TEST");
  const [jiraSummary, setJiraSummary] = useState("Generated Test Cases - QA Requirement");
  const [jiraIssueType, setJiraIssueType] = useState("Task");
  const [jiraConfirmed, setJiraConfirmed] = useState(false);
  const [creatingJira, setCreatingJira] = useState(false);
  const [jiraResult, setJiraResult] = useState(null);

  useEffect(() => {
    fetchConfig();
    fetchJiraProjects();
  }, []);

  const showToast = (msg, type = "info") => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/config');
      const data = await res.json();
      setConfig(data);
      // Pre-fill rawEnv template
      setRawEnvText(
`JIRA_BASE_URL=${data.jiraBaseUrl || 'https://deepikakr10-1795091063666.atlassian.net/'}
JIRA_EMAIL=${data.jiraEmail || 'deepika.kr10@gmail.com'}
JIRA_TOKEN=${data.jiraTokenMasked || 'ATATT...'}
GROQ_API_KEY=${data.groqKeyMasked || 'gsk_...'}
GROQ_MODEL=${data.groqModel || 'openai/gpt-oss-120b'}`
      );
    } catch (e) {
      console.error(e);
    }
  };

  const fetchJiraProjects = async () => {
    try {
      const res = await fetch('/api/jira/projects');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setJiraProjects(data);
          setJiraProjectKey(data[0].key);
        }
      }
    } catch (e) {
      // Jira projects unreachable
    }
  };

  const handleApplyRawEnv = async () => {
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawEnv: rawEnvText }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Configuration updated from .env!", "success");
        fetchConfig();
      } else {
        showToast("Failed to parse .env", "error");
      }
    } catch (e) {
      showToast(`Error updating config: ${e.message}`, "error");
    }
  };

  const testGroq = async () => {
    setTestingGroq(true);
    try {
      const res = await fetch('/api/test-groq', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showToast(data.message, "success");
      } else {
        showToast(`Groq connection failed: ${data.error}`, "error");
      }
    } catch (e) {
      showToast(`Groq test error: ${e.message}`, "error");
    } finally {
      setTestingGroq(false);
    }
  };

  const testJira = async () => {
    setTestingJira(true);
    try {
      const res = await fetch('/api/test-jira', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showToast(`Jira connected as: ${data.displayName} (${data.emailAddress})`, "success");
        fetchJiraProjects();
      } else {
        showToast(`Jira test failed: ${data.error}`, "error");
      }
    } catch (e) {
      showToast(`Jira test error: ${e.message}`, "error");
    } finally {
      setTestingJira(false);
    }
  };

  const handleGenerate = async () => {
    if (!requirements.trim()) {
      showToast("Please enter requirement description", "error");
      return;
    }
    setLoading(true);
    setOutput(null);
    setJiraResult(null);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requirements, testType, priority, count })
      });
      const data = await res.json();
      if (res.ok) {
        setOutput(data);
        showToast(`Generated successfully via ${data.provider}`, "success");
      } else {
        showToast(data.error || "Failed to generate test cases", "error");
      }
    } catch (e) {
      showToast(`Error: ${e.message}`, "error");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!output || !output.content) return;
    navigator.clipboard.writeText(output.content);
    showToast("Markdown copied to clipboard!", "success");
  };

  const downloadMarkdown = () => {
    if (!output || !output.content) return;
    const blob = new Blob([output.content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Test_Cases_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Markdown downloaded!", "success");
  };

  const downloadCSV = () => {
    if (!output || !output.content) return;
    const lines = output.content.split('\n');
    const tableLines = lines.filter(l => l.trim().startsWith('|') && !l.includes(':---'));
    if (tableLines.length === 0) {
      downloadMarkdown();
      return;
    }
    const csvContent = tableLines.map(l => {
      const cells = l.split('|').slice(1, -1).map(c => `"${c.trim().replace(/"/g, '""').replace(/<br>/g, ' ')}"`);
      return cells.join(',');
    }).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Test_Cases_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("CSV downloaded!", "success");
  };

  const handleCreateJiraIssue = async () => {
    if (!jiraConfirmed) {
      showToast("Please check the confirmation box before creating in Jira", "error");
      return;
    }
    setCreatingJira(true);
    try {
      const res = await fetch('/api/jira/create-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectKey: jiraProjectKey,
          summary: jiraSummary,
          description: output.content,
          issueType: jiraIssueType,
          userConfirmed: true,
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setJiraResult(data);
        setShowJiraModal(false);
        showToast(`Jira issue ${data.key} created successfully!`, "success");
      } else {
        showToast(`Failed to create Jira issue: ${data.error}`, "error");
      }
    } catch (e) {
      showToast(`Jira creation error: ${e.message}`, "error");
    } finally {
      setCreatingJira(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Toast Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-xl text-sm font-medium flex items-center space-x-2 border transition-all ${
          notification.type === 'success' ? 'bg-emerald-950 text-emerald-200 border-emerald-700' :
          notification.type === 'error' ? 'bg-rose-950 text-rose-200 border-rose-700' :
          'bg-slate-800 text-slate-200 border-slate-700'
        }`}>
          <span>{notification.type === 'success' ? '✓' : notification.type === 'error' ? '✕' : 'ℹ'}</span>
          <span>{notification.msg}</span>
        </div>
      )}

      {/* Header */}
      <header className="mb-6 flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-800 gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <span className="text-2xl">⚡</span>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              RICE-POT Test Case Generator <span className="text-indigo-400">AI Agent</span>
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              v1.0
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Generates 10-column structured, traceable test cases with positive, negative, boundary and edge scenarios.
          </p>
        </div>

        {/* Integration Status & Settings */}
        <div className="flex items-center space-x-3 text-xs">
          {/* Groq Pill */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1.5 px-3 space-x-2">
            <span className={`w-2 h-2 rounded-full ${config.isGroqKeySet ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
            <span className="text-slate-300 font-mono">Groq: {config.groqModel || 'gpt-oss-120b'}</span>
            <button
              onClick={testGroq}
              disabled={testingGroq}
              className="ml-1 text-indigo-400 hover:text-indigo-300 font-medium underline"
            >
              {testingGroq ? '...' : 'Test'}
            </button>
          </div>

          {/* Jira Pill */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1.5 px-3 space-x-2">
            <span className={`w-2 h-2 rounded-full ${config.isJiraTokenSet ? 'bg-emerald-400' : 'bg-slate-500'}`}></span>
            <span className="text-slate-300 font-mono">Jira: {config.jiraBaseUrl ? 'Configured' : 'Missing'}</span>
            <button
              onClick={testJira}
              disabled={testingJira}
              className="ml-1 text-indigo-400 hover:text-indigo-300 font-medium underline"
            >
              {testingJira ? '...' : 'Test'}
            </button>
          </div>

          {/* Env / Settings Button */}
          <button
            onClick={() => setShowSettings(true)}
            className="flex items-center space-x-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 px-3 py-1.5 rounded-lg font-medium transition"
          >
            <span>⚙️</span>
            <span>.env Config</span>
          </button>
        </div>
      </header>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Requirements & Config (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-semibold text-slate-200">
                Requirements / User Story
              </label>
              <span className="text-xs text-slate-400 font-mono">
                {requirements.length} chars
              </span>
            </div>

            {/* Presets */}
            <div className="mb-3">
              <span className="text-xs text-slate-400 block mb-1.5">Load Sample Preset:</span>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_PRESETS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setRequirements(p.text)}
                    className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded border border-slate-700 transition"
                  >
                    Sample {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            {/* Textarea */}
            <textarea
              rows={8}
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder="Paste user stories, acceptance criteria, or feature descriptions..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono"
            />

            {/* Parameters Grid */}
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Test Type</label>
                <select
                  value={testType}
                  onChange={(e) => setTestType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-md p-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="All">All Types</option>
                  <option value="Positive">Positive</option>
                  <option value="Negative">Negative</option>
                  <option value="Boundary">Boundary / Edge</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-md p-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="All">All Priorities</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Count</label>
                <select
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-md p-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value={3}>3 Cases</option>
                  <option value={5}>5 Cases</option>
                  <option value={10}>10 Cases</option>
                </select>
              </div>
            </div>

            {/* Generate Action Button */}
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full mt-5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:opacity-50 text-white font-semibold py-2.5 px-4 rounded-lg shadow-md transition flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                  </svg>
                  <span>Generating RICE-POT Test Cases...</span>
                </>
              ) : (
                <>
                  <span>⚡</span>
                  <span>Generate Test Cases</span>
                </>
              )}
            </button>
          </div>

          {/* Jira Success Banner */}
          {jiraResult && (
            <div className="bg-emerald-950/60 border border-emerald-700/80 rounded-xl p-4 text-sm text-emerald-200">
              <div className="flex items-center space-x-2 font-bold mb-1">
                <span>✓</span>
                <span>Jira Issue Created: {jiraResult.key}</span>
              </div>
              <p className="text-xs text-emerald-300 mb-2">
                The test cases have been recorded into Jira task {jiraResult.key}.
              </p>
              <a
                href={jiraResult.url}
                target="_blank"
                rel="noreferrer"
                className="inline-block text-xs bg-emerald-700 hover:bg-emerald-600 text-white font-medium px-3 py-1.5 rounded transition"
              >
                Open in Jira &rarr;
              </a>
            </div>
          )}
        </div>

        {/* Right Column: Output & Actions (7 cols) */}
        <div className="lg:col-span-7">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg min-h-[500px] flex flex-col">
            {/* Output Header Toolbar */}
            <div className="flex flex-wrap items-center justify-between pb-4 border-b border-slate-800 gap-2 mb-4">
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-semibold text-slate-100">Generated Output</h2>
                {output && (
                  <span className="text-xs bg-slate-800 text-indigo-300 border border-slate-700 px-2 py-0.5 rounded">
                    {output.provider}
                  </span>
                )}
              </div>

              {output && (
                <div className="flex items-center space-x-2">
                  {/* View Mode Toggle */}
                  <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-xs mr-2">
                    <button
                      onClick={() => setViewMode('rendered')}
                      className={`px-2.5 py-1 rounded ${viewMode === 'rendered' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                    >
                      Table View
                    </button>
                    <button
                      onClick={() => setViewMode('raw')}
                      className={`px-2.5 py-1 rounded ${viewMode === 'raw' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                    >
                      Markdown
                    </button>
                  </div>

                  {/* Actions */}
                  <button
                    onClick={copyToClipboard}
                    title="Copy Markdown"
                    className="p-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded border border-slate-700"
                  >
                    📋 Copy
                  </button>
                  <button
                    onClick={downloadMarkdown}
                    title="Download .md"
                    className="p-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded border border-slate-700"
                  >
                    ⬇ .md
                  </button>
                  <button
                    onClick={downloadCSV}
                    title="Download .csv"
                    className="p-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded border border-slate-700"
                  >
                    ⬇ .csv
                  </button>
                  <button
                    onClick={() => {
                      setJiraConfirmed(false);
                      setShowJiraModal(true);
                    }}
                    className="p-1.5 px-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded shadow"
                  >
                    + Jira Issue
                  </button>
                </div>
              )}
            </div>

            {/* Output Body */}
            <div className="flex-1 overflow-auto">
              {!output && !loading && (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500">
                  <span className="text-4xl mb-3">📝</span>
                  <p className="text-sm font-medium">Ready to generate test cases.</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm">
                    Enter requirements or select a preset on the left, then click "Generate Test Cases".
                  </p>
                </div>
              )}

              {loading && (
                <div className="h-full flex flex-col items-center justify-center p-8 space-y-3">
                  <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-sm text-slate-300 font-medium">Synthesizing RICE-POT Test Cases...</p>
                  <p className="text-xs text-slate-500">Checking business rules, preconditions, boundaries & edge cases</p>
                </div>
              )}

              {output && viewMode === 'rendered' && (
                <div
                  className="markdown-body text-slate-200 overflow-x-auto text-sm"
                  dangerouslySetInnerHTML={{ __html: marked.parse(output.content) }}
                />
              )}

              {output && viewMode === 'raw' && (
                <pre className="p-4 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {output.content}
                </pre>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Environment / Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 max-w-xl w-full shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <span>⚙️</span>
                <span>Environment Configuration (.env)</span>
              </h3>
              <button
                onClick={() => setShowSettings(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 my-4">
              <p className="text-xs text-slate-400">
                You can enter or paste your complete <code className="text-indigo-400">.env</code> file contents below. Keys parsed automatically: <code className="text-slate-300">GROQ_API_KEY, GROQ_MODEL, JIRA_BASE_URL, JIRA_EMAIL, JIRA_TOKEN</code>.
              </p>

              <textarea
                rows={8}
                value={rawEnvText}
                onChange={(e) => setRawEnvText(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
                placeholder="GROQ_API_KEY=gsk_...&#10;GROQ_MODEL=openai/gpt-oss-120b&#10;JIRA_BASE_URL=https://your-domain.atlassian.net&#10;JIRA_EMAIL=user@example.com&#10;JIRA_TOKEN=ATATT..."
              />

              <div className="flex items-center justify-between pt-2">
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={testGroq}
                    disabled={testingGroq}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 rounded border border-slate-700"
                  >
                    {testingGroq ? 'Testing Groq...' : 'Test Groq'}
                  </button>
                  <button
                    type="button"
                    onClick={testJira}
                    disabled={testingJira}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 rounded border border-slate-700"
                  >
                    {testingJira ? 'Testing Jira...' : 'Test Jira'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleApplyRawEnv}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-lg shadow"
                >
                  Save & Apply .env
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Jira Issue Creation Confirmation Modal */}
      {showJiraModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 max-w-lg w-full shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <span>🎯</span>
                <span>Create Jira Issue</span>
              </h3>
              <button
                onClick={() => setShowJiraModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 my-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Target Project Key</label>
                {jiraProjects.length > 0 ? (
                  <select
                    value={jiraProjectKey}
                    onChange={(e) => setJiraProjectKey(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-sm text-white"
                  >
                    {jiraProjects.map((p) => (
                      <option key={p.key} value={p.key}>{p.name} ({p.key})</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={jiraProjectKey}
                    onChange={(e) => setJiraProjectKey(e.target.value)}
                    placeholder="e.g. TEST"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-sm text-white font-mono"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Issue Summary</label>
                <input
                  type="text"
                  value={jiraSummary}
                  onChange={(e) => setJiraSummary(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Issue Type</label>
                <select
                  value={jiraIssueType}
                  onChange={(e) => setJiraIssueType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-sm text-white"
                >
                  <option value="Task">Task</option>
                  <option value="Story">Story</option>
                  <option value="Bug">Bug</option>
                </select>
              </div>

              {/* Explicit Confirmation Checkbox */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3">
                <label className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={jiraConfirmed}
                    onChange={(e) => setJiraConfirmed(e.target.checked)}
                    className="mt-1 w-4 h-4 text-indigo-600 rounded border-slate-700 focus:ring-indigo-500"
                  />
                  <span className="text-xs text-slate-300 leading-snug">
                    I have reviewed the generated test cases and explicitly confirm creating this issue in the connected Jira workspace.
                  </span>
                </label>
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setShowJiraModal(false)}
                className="px-4 py-2 text-sm text-slate-300 hover:text-white bg-slate-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateJiraIssue}
                disabled={creatingJira || !jiraConfirmed}
                className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:bg-blue-800 rounded-lg shadow flex items-center space-x-2"
              >
                {creatingJira ? 'Creating...' : 'Confirm & Create Issue'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
