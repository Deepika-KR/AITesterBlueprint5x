const { useState, useEffect } = React;

const SAMPLE_PRESETS = {
  login: {
    projectName: 'Web Application Login',
    objective: 'Allow registered users to log in securely using their email address and password, verifying mandatory validation messages.',
    overview: 'Authentication module for web application providing user authentication and validation handling.',
    requirements: `REQ-AUTH-01: Registered users must be able to sign in with valid email and password.
REQ-AUTH-02: Missing email field should display error: "Email is required".
REQ-AUTH-03: Missing password field should display error: "Password is required".
REQ-AUTH-04: Both fields blank should display both validation messages.`,
    inScope: 'Login page, email and password inputs, form validations, error messages for missing credentials.',
    outScope: 'Password reset, MFA, account lockout, and session token persistence (until specifications are provided).',
    techStack: 'React Frontend, Node.js REST API, PostgreSQL database.',
    testEnv: 'QA Staging environment (https://staging-app.example.com/login)',
    risks: 'Valid test credentials not provisioned yet; target QA environment access awaiting DevOps confirmation.',
  },
  ecommerce: {
    projectName: 'E-Commerce Cart & Checkout Flow',
    objective: 'Validate cart calculation, discount coupon application, address selection, and order placement flows.',
    overview: 'Core transactional customer journey from shopping cart review to order confirmation.',
    requirements: `REQ-CHK-01: User can add/remove items and change quantity in shopping cart.
REQ-CHK-02: System must calculate subtotal, VAT (10%), and shipping fees accurately.
REQ-CHK-03: Promo code DISCOUNT10 must deduct 10% from cart subtotal.
REQ-CHK-04: Order placement should generate a unique Order ID and confirmation email.`,
    inScope: 'Cart item manipulation, price & tax calculation, promo code verification, shipping address form, checkout submission.',
    outScope: 'Third-party payment gateway internal banking ledger reconciliation.',
    techStack: 'Next.js, Node.js Microservices, Stripe Checkout Mock, Redis Cache.',
    testEnv: 'UAT Pre-prod cluster with mock payment gateway.',
    risks: 'Tax calculation rule changes pending finance approval; 3rd party shipping API rate limits.',
  },
  api: {
    projectName: 'Payment Gateway REST API v2',
    objective: 'Validate payment capture, refund processing, idempotency headers, and webhook notifications across REST API endpoints.',
    overview: 'Backend payment processing service supporting multi-currency charges and asynchronous webhook dispatching.',
    requirements: `REQ-PAY-01: POST /v2/charges must process valid charge requests and return 201 Created with transaction ID.
REQ-PAY-02: Duplicate Idempotency-Key within 24 hours must return the cached transaction response without double-charging.
REQ-PAY-03: POST /v2/refunds must issue partial or full refunds up to the original authorized amount.
REQ-PAY-04: Webhook event "payment.success" must be delivered within 3 seconds of transaction capture.`,
    inScope: 'REST API endpoints (/v2/charges, /v2/refunds, /v2/webhooks), response schemas, HTTP status codes, idempotency verification.',
    outScope: 'Legacy v1 payment endpoints and frontend UI checkout widget.',
    techStack: 'Go REST API, Docker containers, Kafka event stream, PostgreSQL.',
    testEnv: 'Isolated sandbox environment with simulated bank responses.',
    risks: 'Webhook delivery retry latency under network partition.',
  },
};

function App() {
  // Input fields
  const [form, setForm] = useState({
    projectName: '',
    objective: '',
    overview: '',
    requirements: '',
    inScope: '',
    outScope: '',
    techStack: '',
    testEnv: '',
    risks: '',
    detailLevel: 'Standard',
  });

  // Strategy State
  const [strategy, setStrategy] = useState('');
  const [activeTab, setActiveTab] = useState('preview'); // 'preview' | 'edit'
  const [isGenerating, setIsGenerating] = useState(false);
  const [engineInfo, setEngineInfo] = useState(null);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Jira Fetch Input
  const [jiraFetchKey, setJiraFetchKey] = useState('SAM1-1');
  const [isFetchingJira, setIsFetchingJira] = useState(false);

  // Settings & Config
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState('env'); // 'env' | 'fields'
  const [rawEnvText, setRawEnvText] = useState('');
  const [envStatusMsg, setEnvStatusMsg] = useState(null);

  const [config, setConfig] = useState({
    jiraBaseUrl: '',
    jiraEmail: '',
    isJiraTokenSet: false,
    jiraTokenMasked: '',
    isGroqKeySet: false,
    groqKeyMasked: '',
    groqModel: 'openai/gpt-oss-120b',
  });
  const [settingsForm, setSettingsForm] = useState({
    jiraBaseUrl: '',
    jiraEmail: '',
    jiraToken: '',
    groqApiKey: '',
    groqModel: 'openai/gpt-oss-120b',
  });

  const [jiraTestStatus, setJiraTestStatus] = useState({ loading: false, msg: '', error: false });
  const [groqTestStatus, setGroqTestStatus] = useState({ loading: false, msg: '', error: false });

  // Jira Create Modal
  const [showJiraModal, setShowJiraModal] = useState(false);
  const [jiraProjects, setJiraProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('SAM1');
  const [jiraIssueSummary, setJiraIssueSummary] = useState('');
  const [isCreatingJira, setIsCreatingJira] = useState(false);
  const [jiraCreatedResult, setJiraCreatedResult] = useState(null);

  // Fetch initial config
  useEffect(() => {
    fetchConfig();
    loadPreset('login');
  }, []);

  const fetchConfig = async () => {
    try {
      const resp = await fetch('/api/config');
      const data = await resp.json();
      setConfig(data);
      setSettingsForm(prev => ({
        ...prev,
        jiraBaseUrl: data.jiraBaseUrl || '',
        jiraEmail: data.jiraEmail || '',
        groqModel: data.groqModel || 'openai/gpt-oss-120b',
      }));

      // Default sample .env template for user convenience
      setRawEnvText(
`# Enter or Paste your .env file here:
GROQ_API_KEY=${data.isGroqKeySet ? data.groqKeyMasked : 'gsk_...'}
GROQ_MODEL=${data.groqModel || 'openai/gpt-oss-120b'}
JIRA_BASE_URL=${data.jiraBaseUrl || 'https://your-domain.atlassian.net'}
JIRA_EMAIL=${data.jiraEmail || 'user@example.com'}
JIRA_TOKEN=${data.isJiraTokenSet ? data.jiraTokenMasked : 'ATATT...'}`
      );
    } catch (err) {
      console.warn('Could not fetch config:', err);
    }
  };

  const loadPreset = (presetKey) => {
    if (SAMPLE_PRESETS[presetKey]) {
      setForm(prev => ({
        ...prev,
        ...SAMPLE_PRESETS[presetKey],
      }));
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  // Fetch Jira issue to pre-fill
  const handleFetchJiraIssue = async () => {
    if (!jiraFetchKey.trim()) return;
    setIsFetchingJira(true);
    setErrorMessage('');
    try {
      const resp = await fetch('/api/jira/fetch-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issueKey: jiraFetchKey.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to fetch Jira issue');

      const issue = data.issue;
      setForm(prev => ({
        ...prev,
        projectName: issue.projectName ? `${issue.projectName} (${issue.key})` : `${issue.key}: ${issue.summary}`,
        objective: `Validate functionality and acceptance criteria for Jira issue ${issue.key}: ${issue.summary}`,
        requirements: `Issue Key: ${issue.key}\nSummary: ${issue.summary}\nType: ${issue.issueType}\n\nDescription:\n${issue.description}`,
        inScope: `${issue.summary} functionality and associated acceptance criteria.`,
      }));
    } catch (err) {
      setErrorMessage(`Jira Fetch Error: ${err.message}`);
    } finally {
      setIsFetchingJira(false);
    }
  };

  // Generate Strategy
  const handleGenerateStrategy = async () => {
    setIsGenerating(true);
    setErrorMessage('');
    try {
      const resp = await fetch('/api/generate-strategy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Generation failed');

      setStrategy(data.strategy);
      setEngineInfo({ engine: data.engine, model: data.model });
      setActiveTab('preview');
    } catch (err) {
      setErrorMessage(err.message || 'Error generating test strategy');
    } finally {
      setIsGenerating(false);
    }
  };

  // Copy to Clipboard
  const handleCopy = () => {
    if (!strategy) return;
    navigator.clipboard.writeText(strategy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Download Markdown
  const handleDownload = () => {
    if (!strategy) return;
    const blob = new Blob([strategy], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (form.projectName || 'Project').replace(/[^a-zA-Z0-9_-]/g, '_');
    link.href = url;
    link.download = `Test_Strategy_${safeName}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Open Jira Modal
  const handleOpenJiraModal = async () => {
    setJiraCreatedResult(null);
    setJiraIssueSummary(`Test Strategy Execution: ${form.projectName || 'New Feature'}`);
    setShowJiraModal(true);

    try {
      const resp = await fetch('/api/jira/projects');
      const data = await resp.json();
      if (data.success && data.projects.length > 0) {
        setJiraProjects(data.projects);
        setSelectedProject(data.projects[0].key);
      }
    } catch (err) {
      console.warn('Could not load projects:', err);
    }
  };

  // Create Jira Issue
  const handleCreateJiraIssue = async () => {
    if (!selectedProject || !jiraIssueSummary) return;
    setIsCreatingJira(true);
    try {
      const resp = await fetch('/api/jira/create-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectKey: selectedProject,
          summary: jiraIssueSummary,
          description: strategy ? strategy.slice(0, 3000) : 'Test Strategy Document',
          issueType: 'Task',
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to create Jira issue');

      setJiraCreatedResult(data);
    } catch (err) {
      alert(`Jira Issue Creation Error: ${err.message}`);
    } finally {
      setIsCreatingJira(false);
    }
  };

  // Apply Raw .env
  const handleApplyRawEnv = async () => {
    setEnvStatusMsg({ loading: true, text: 'Applying environment variables...' });
    try {
      const resp = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawEnv: rawEnvText }),
      });
      const data = await resp.json();
      if (data.success) {
        await fetchConfig();
        setEnvStatusMsg({ success: true, text: 'Environment configuration applied successfully!' });
      } else {
        setEnvStatusMsg({ error: true, text: data.error || 'Failed to apply .env' });
      }
    } catch (err) {
      setEnvStatusMsg({ error: true, text: err.message });
    }
  };

  // Save Settings from Form
  const handleSaveSettings = async () => {
    try {
      const resp = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settingsForm),
      });
      const data = await resp.json();
      if (data.success) {
        await fetchConfig();
        alert('Settings saved successfully!');
      }
    } catch (err) {
      alert('Failed to save settings: ' + err.message);
    }
  };

  // Test Jira Connection
  const handleTestJira = async () => {
    setJiraTestStatus({ loading: true, msg: '', error: false });
    try {
      const resp = await fetch('/api/test-jira', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jiraBaseUrl: settingsForm.jiraBaseUrl,
          jiraEmail: settingsForm.jiraEmail,
          jiraToken: settingsForm.jiraToken,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Jira connection failed');
      setJiraTestStatus({ loading: false, msg: data.message, error: false });
    } catch (err) {
      setJiraTestStatus({ loading: false, msg: err.message, error: true });
    }
  };

  // Test Groq Connection
  const handleTestGroq = async () => {
    setGroqTestStatus({ loading: true, msg: '', error: false });
    try {
      const resp = await fetch('/api/test-groq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groqApiKey: settingsForm.groqApiKey,
          groqModel: settingsForm.groqModel,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Groq connection failed');
      setGroqTestStatus({ loading: false, msg: data.message, error: false });
    } catch (err) {
      setGroqTestStatus({ loading: false, msg: err.message, error: true });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-900 text-slate-100">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-30 px-6 py-3.5 flex items-center justify-between shadow-md">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20 font-bold text-white text-lg">
            ⚡
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              RICE-POT Test Strategy Builder
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20">
                AI Agent
              </span>
            </h1>
            <p className="text-xs text-slate-400">Risk-based, traceable, deterministic QA strategy generation</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {/* Status Badges */}
          <div className="flex items-center space-x-2 text-xs">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border ${
              config.isGroqKeySet ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${config.isGroqKeySet ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
              Groq LLM ({config.groqModel || 'Active'})
            </span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border ${
              config.isJiraTokenSet ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${config.isJiraTokenSet ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
              Jira Connected
            </span>
          </div>

          <button
            onClick={() => { setShowSettings(true); setSettingsTab('env'); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 transition border border-indigo-500/40"
          >
            📋 Enter .env File
          </button>

          <button
            onClick={() => { setShowSettings(true); setSettingsTab('fields'); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition border border-slate-700"
          >
            ⚙️ Settings
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-[1700px] w-full mx-auto">
        {/* Left Column: Input Form (5 cols) */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          {/* Quick Presets & Jira Fetch Bar */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Quick Presets:</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => loadPreset('login')}
                  className="px-2.5 py-1 text-xs rounded bg-slate-800 hover:bg-sky-600/30 hover:text-sky-300 text-slate-300 transition border border-slate-700/60"
                >
                  🔑 Web Login
                </button>
                <button
                  onClick={() => loadPreset('ecommerce')}
                  className="px-2.5 py-1 text-xs rounded bg-slate-800 hover:bg-sky-600/30 hover:text-sky-300 text-slate-300 transition border border-slate-700/60"
                >
                  🛒 Checkout
                </button>
                <button
                  onClick={() => loadPreset('api')}
                  className="px-2.5 py-1 text-xs rounded bg-slate-800 hover:bg-sky-600/30 hover:text-sky-300 text-slate-300 transition border border-slate-700/60"
                >
                  🔌 REST API
                </button>
              </div>
            </div>

            {/* Jira Fetch row */}
            <div className="pt-2.5 border-t border-slate-800/80 flex items-center gap-2">
              <span className="text-xs text-slate-400 whitespace-nowrap">From Jira:</span>
              <input
                type="text"
                placeholder="e.g. SAM1-1"
                value={jiraFetchKey}
                onChange={(e) => setJiraFetchKey(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-sky-500"
              />
              <button
                onClick={handleFetchJiraIssue}
                disabled={isFetchingJira}
                className="px-3 py-1 text-xs rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium transition"
              >
                {isFetchingJira ? 'Fetching...' : 'Fetch'}
              </button>
            </div>
          </div>

          {/* Form container */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 shadow-sm flex-1 flex flex-col gap-3.5 overflow-y-auto max-h-[calc(100vh-210px)]">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Project Name *</label>
              <input
                type="text"
                name="projectName"
                value={form.projectName}
                onChange={handleInputChange}
                placeholder="e.g. Web Application Login"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Objective / Business Goal</label>
              <textarea
                rows={2}
                name="objective"
                value={form.objective}
                onChange={handleInputChange}
                placeholder="e.g. Allow registered users to sign in with email and password..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Requirements / User Stories / Acceptance Criteria *</label>
              <textarea
                rows={4}
                name="requirements"
                value={form.requirements}
                onChange={handleInputChange}
                placeholder="Enter user stories, requirement specifications, or acceptance criteria..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500 font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">In-Scope Items</label>
                <textarea
                  rows={2}
                  name="inScope"
                  value={form.inScope}
                  onChange={handleInputChange}
                  placeholder="Features in release scope..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Out-of-Scope Items</label>
                <textarea
                  rows={2}
                  name="outScope"
                  value={form.outScope}
                  onChange={handleInputChange}
                  placeholder="Exclusions or deferred features..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Tech Stack & Architecture</label>
                <input
                  type="text"
                  name="techStack"
                  value={form.techStack}
                  onChange={handleInputChange}
                  placeholder="e.g. React, Node.js, PostgreSQL"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Test Environments & Tools</label>
                <input
                  type="text"
                  name="testEnv"
                  value={form.testEnv}
                  onChange={handleInputChange}
                  placeholder="e.g. Staging QA URL, Jira, Postman"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Known Risks, Constraints & Dependencies</label>
              <textarea
                rows={2}
                name="risks"
                value={form.risks}
                onChange={handleInputChange}
                placeholder="Missing credentials, environment stability, 3rd party dependencies..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Detail Level:</span>
                <select
                  name="detailLevel"
                  value={form.detailLevel}
                  onChange={handleInputChange}
                  className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="Standard">Standard (22 Sections)</option>
                  <option value="Concise">Concise Focus</option>
                  <option value="Detailed">Detailed Deep-Dive</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setForm({
                  projectName: '', objective: '', overview: '', requirements: '', inScope: '', outScope: '', techStack: '', testEnv: '', risks: '', detailLevel: 'Standard'
                })}
                className="text-xs text-slate-400 hover:text-rose-400 transition"
              >
                Clear Form
              </button>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                ⚠️ {errorMessage}
              </div>
            )}

            {/* Submit Button */}
            <button
              onClick={handleGenerateStrategy}
              disabled={isGenerating || !form.projectName.trim()}
              className="mt-2 w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-sky-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                  </svg>
                  <span>Analyzing & Generating Strategy...</span>
                </>
              ) : (
                <>
                  <span>🚀 Generate Test Strategy</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Right Column: Output Strategy Document (7 cols) */}
        <section className="lg:col-span-7 flex flex-col bg-slate-950/60 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          {/* Output Header */}
          <div className="border-b border-slate-800 bg-slate-900/60 px-5 py-3 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex bg-slate-900 rounded-lg p-0.5 border border-slate-700/60">
                <button
                  onClick={() => setActiveTab('preview')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                    activeTab === 'preview' ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Document Preview
                </button>
                <button
                  onClick={() => setActiveTab('edit')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                    activeTab === 'edit' ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Edit Markdown
                </button>
              </div>

              {engineInfo && (
                <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/50">
                  {engineInfo.engine} ({engineInfo.model})
                </span>
              )}
            </div>

            {/* Actions: Copy, Download, Create in Jira */}
            <div className="flex items-center space-x-2">
              <button
                onClick={handleCopy}
                disabled={!strategy}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-40 transition flex items-center gap-1.5"
                title="Copy Markdown to Clipboard"
              >
                {copied ? (
                  <>
                    <span className="text-emerald-400 font-bold">✓</span>
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <span>📋</span>
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                onClick={handleDownload}
                disabled={!strategy}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-40 transition flex items-center gap-1.5"
                title="Download as .md file"
              >
                <span>💾</span>
                <span>Download .md</span>
              </button>

              <button
                onClick={handleOpenJiraModal}
                disabled={!strategy}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-40 transition flex items-center gap-1.5 shadow-sm"
                title="Create Jira issue"
              >
                <span>🏷️</span>
                <span>Create in Jira</span>
              </button>
            </div>
          </div>

          {/* Strategy View Area */}
          <div className="flex-1 p-6 overflow-y-auto max-h-[calc(100vh-190px)]">
            {!strategy ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-20 text-slate-500">
                <div className="text-4xl mb-3">📋</div>
                <h3 className="text-base font-semibold text-slate-300">No Test Strategy Generated Yet</h3>
                <p className="text-xs text-slate-500 max-w-sm mt-1">
                  Fill in the project requirements or select a preset on the left, then click <strong>Generate Test Strategy</strong>.
                </p>
              </div>
            ) : activeTab === 'preview' ? (
              <div
                className="markdown-body"
                dangerouslySetInnerHTML={{ __html: marked.parse(strategy) }}
              />
            ) : (
              <textarea
                value={strategy}
                onChange={(e) => setStrategy(e.target.value)}
                className="w-full h-full min-h-[500px] bg-slate-900 border border-slate-800 rounded-lg p-4 font-mono text-xs text-slate-200 focus:outline-none focus:border-sky-500 leading-relaxed resize-none"
              />
            )}
          </div>
        </section>
      </main>

      {/* Settings / .env Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="font-bold text-white text-base">Configuration & Environment</h3>
                <div className="flex bg-slate-950 rounded-lg p-0.5 border border-slate-800">
                  <button
                    onClick={() => setSettingsTab('env')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                      settingsTab === 'env' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    📋 Enter .env File
                  </button>
                  <button
                    onClick={() => setSettingsTab('fields')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                      settingsTab === 'fields' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    ⚙️ Field Settings
                  </button>
                </div>
              </div>

              <button
                onClick={() => setShowSettings(false)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {settingsTab === 'env' ? (
                /* Tab 1: Raw .env paste */
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-200">
                      Paste or Modify your <code className="text-sky-400 font-mono">.env</code> Content:
                    </label>
                    <span className="text-[11px] text-slate-400">Updates live server configuration</span>
                  </div>

                  <textarea
                    rows={9}
                    value={rawEnvText}
                    onChange={(e) => setRawEnvText(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-slate-200 focus:outline-none focus:border-indigo-500 leading-relaxed resize-none"
                    placeholder="GROQ_API_KEY=gsk_...
GROQ_MODEL=openai/gpt-oss-120b
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_EMAIL=you@example.com
JIRA_TOKEN=ATATT..."
                  />

                  {envStatusMsg && (
                    <div className={`p-2.5 rounded-lg text-xs border ${
                      envStatusMsg.error ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    }`}>
                      {envStatusMsg.text}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <div className="text-[11px] text-slate-400">
                      Keys parsed: <span className="text-slate-300 font-mono">GROQ_API_KEY, GROQ_MODEL, JIRA_BASE_URL, JIRA_EMAIL, JIRA_TOKEN</span>
                    </div>
                    <button
                      onClick={handleApplyRawEnv}
                      className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md transition"
                    >
                      Apply .env Configuration
                    </button>
                  </div>
                </div>
              ) : (
                /* Tab 2: Individual Form Fields */
                <div className="space-y-4">
                  {/* Groq Settings */}
                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-sky-400">Groq LLM API</h4>
                      <span className="text-xs text-slate-400">
                        Status: {config.isGroqKeySet ? `Configured (${config.groqKeyMasked})` : 'Not Set'}
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">API Key</label>
                      <input
                        type="password"
                        placeholder="gsk_..."
                        value={settingsForm.groqApiKey}
                        onChange={(e) => setSettingsForm({ ...settingsForm, groqApiKey: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">Model Name</label>
                      <input
                        type="text"
                        value={settingsForm.groqModel}
                        onChange={(e) => setSettingsForm({ ...settingsForm, groqModel: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 font-mono"
                      />
                      <span className="text-[10px] text-slate-400 mt-0.5 block">Supported: openai/gpt-oss-120b, openai/gpt-oss-20b, qwen/qwen3.8-27b</span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        onClick={handleTestGroq}
                        disabled={groqTestStatus.loading}
                        className="px-3 py-1 text-xs rounded bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/30 font-medium transition"
                      >
                        {groqTestStatus.loading ? 'Testing...' : 'Test Groq Connection'}
                      </button>
                      {groqTestStatus.msg && (
                        <span className={`text-xs ${groqTestStatus.error ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {groqTestStatus.msg}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Jira Settings */}
                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400">Atlassian Jira</h4>
                      <span className="text-xs text-slate-400">
                        Status: {config.isJiraTokenSet ? `Configured (${config.jiraTokenMasked})` : 'Not Set'}
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">Base URL</label>
                      <input
                        type="text"
                        placeholder="https://your-domain.atlassian.net"
                        value={settingsForm.jiraBaseUrl}
                        onChange={(e) => setSettingsForm({ ...settingsForm, jiraBaseUrl: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">Login Email</label>
                      <input
                        type="text"
                        placeholder="qa@example.com"
                        value={settingsForm.jiraEmail}
                        onChange={(e) => setSettingsForm({ ...settingsForm, jiraEmail: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">API Token</label>
                      <input
                        type="password"
                        placeholder="Jira API Token"
                        value={settingsForm.jiraToken}
                        onChange={(e) => setSettingsForm({ ...settingsForm, jiraToken: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 font-mono"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        onClick={handleTestJira}
                        disabled={jiraTestStatus.loading}
                        className="px-3 py-1 text-xs rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/30 font-medium transition"
                      >
                        {jiraTestStatus.loading ? 'Testing...' : 'Test Jira Connection'}
                      </button>
                      {jiraTestStatus.msg && (
                        <span className={`text-xs ${jiraTestStatus.error ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {jiraTestStatus.msg}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-800 px-6 py-4 flex items-center justify-end gap-3 bg-slate-950/60">
              <button
                onClick={() => setShowSettings(false)}
                className="px-4 py-1.5 text-xs rounded-lg text-slate-400 hover:text-white transition"
              >
                Close
              </button>
              {settingsTab === 'fields' && (
                <button
                  onClick={handleSaveSettings}
                  className="px-4 py-1.5 text-xs rounded-lg bg-sky-500 hover:bg-sky-400 text-white font-semibold transition"
                >
                  Save Changes
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Jira Create Issue Modal */}
      {showJiraModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                🏷️ Create Jira Task from Test Strategy
              </h3>
              <button
                onClick={() => setShowJiraModal(false)}
                className="text-slate-400 hover:text-white text-base font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              {jiraCreatedResult ? (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl space-y-2 text-center">
                  <div className="text-2xl">🎉</div>
                  <h4 className="text-emerald-300 font-bold text-sm">Issue Created Successfully!</h4>
                  <p className="text-xs text-slate-300">
                    Jira Issue Key: <span className="font-mono font-bold text-white">{jiraCreatedResult.key}</span>
                  </p>
                  <a
                    href={jiraCreatedResult.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 mt-2 px-3 py-1 text-xs rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition"
                  >
                    Open in Jira ↗
                  </a>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Target Jira Project</label>
                    <select
                      value={selectedProject}
                      onChange={(e) => setSelectedProject(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    >
                      {jiraProjects.length > 0 ? (
                        jiraProjects.map(p => (
                          <option key={p.key} value={p.key}>{p.name} ({p.key})</option>
                        ))
                      ) : (
                        <>
                          <option value="SAM1">(Example) Billing System Dev (SAM1)</option>
                          <option value="KAN">QA Testing (KAN)</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Issue Summary / Title</label>
                    <input
                      type="text"
                      value={jiraIssueSummary}
                      onChange={(e) => setJiraIssueSummary(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <p className="text-[11px] text-slate-400">
                    This will create a new Task in Jira containing the generated Test Strategy summary and execution checklist.
                  </p>
                </>
              )}
            </div>

            <div className="border-t border-slate-800 px-6 py-4 flex items-center justify-end gap-3 bg-slate-950/60">
              <button
                onClick={() => setShowJiraModal(false)}
                className="px-4 py-1.5 text-xs rounded-lg text-slate-400 hover:text-white transition"
              >
                {jiraCreatedResult ? 'Done' : 'Cancel'}
              </button>
              {!jiraCreatedResult && (
                <button
                  onClick={handleCreateJiraIssue}
                  disabled={isCreatingJira || !jiraIssueSummary}
                  className="px-4 py-1.5 text-xs rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold disabled:opacity-50 transition flex items-center gap-1.5"
                >
                  {isCreatingJira ? 'Creating in Jira...' : 'Confirm & Create Issue'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
