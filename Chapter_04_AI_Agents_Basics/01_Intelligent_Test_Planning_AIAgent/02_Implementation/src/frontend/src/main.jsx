import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

function App() {
  const [page, setPage] = useState("main");
  const [authenticated, setAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [issueId, setIssueId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState("");
  const [issue, setIssue] = useState(null);
  const [status, setStatus] = useState(null);
  const [statusError, setStatusError] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    fetch("/api/auth/session", { credentials: "same-origin" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to check authentication.");
        setAuthenticated(data.authenticated);
      })
      .catch((err) => setAuthError(err.message))
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    fetch("/api/config/status", { credentials: "same-origin" })
      .then(async (response) => {
        const data = await response.json();
        if (response.status === 401) {
          setAuthenticated(false);
          throw new Error(data.error || "Sign in again to continue.");
        }
        if (!response.ok) throw new Error(data.error || "Unable to load configuration status.");
        setStatus(data);
      })
      .catch((err) => setStatusError(err.message));
  }, [authenticated]);

  async function login(event) {
    event.preventDefault();
    setAuthError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to sign in.");
      setPassword("");
      setAuthenticated(true);
    } catch (err) {
      setAuthError(err.message);
    }
  }

  async function logout() {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin"
      });
      if (response.status === 401) {
        setAuthenticated(false);
        setStatus(null);
        setPlan("");
        setIssue(null);
        return;
      }
      if (!response.ok) throw new Error("Unable to sign out. Please try again.");
      setAuthenticated(false);
      setStatus(null);
      setPlan("");
      setIssue(null);
      setTestResult(null);
      setAuthError("");
    } catch (err) {
      setAuthError(err.message);
    }
  }

  async function generate(event) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    setPlan("");
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ issueId: issueId.trim().toUpperCase() })
      });
      const data = await response.json();
      if (response.status === 401) setAuthenticated(false);
      if (!response.ok) throw new Error(data.error || "Unable to generate the test plan.");
      setIssue(data.issue);
      setPlan(data.plan);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function testEndpoint(path) {
    setTesting(true);
    setTestResult(null);
    try {
      const response = await fetch(path, { method: "POST", credentials: "same-origin" });
      const data = await response.json();
      if (response.status === 401) setAuthenticated(false);
      if (!response.ok) throw new Error(data.error);
      setTestResult({ message: data.message, error: false });
    } catch (err) {
      setTestResult({ message: err.message, error: true });
    } finally {
      setTesting(false);
    }
  }

  if (authLoading) {
    return <main className="app"><section className="panel auth-panel">Checking sign-in...</section></main>;
  }

  if (!authenticated) {
    return (
      <main className="app">
        <section className="panel auth-panel">
          <h1>Sign in</h1>
          <form onSubmit={login} className="prompt">
            <label htmlFor="app-password">Application password</label>
            <input
              id="app-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              maxLength={1024}
            />
            <button type="submit">Sign in</button>
          </form>
          {authError && <p className="state error" role="alert">{authError}</p>}
        </section>
      </main>
    );
  }

  return (
    <main className="app">
      <nav className="tabs" aria-label="Application pages">
        <button className={page === "main" ? "active" : ""} onClick={() => setPage("main")}>Main page</button>
        <button className={page === "settings" ? "active" : ""} onClick={() => setPage("settings")}>Settings</button>
        <button className="sign-out" onClick={logout}>Sign out</button>
      </nav>
      {authError && <p className="state error" role="alert">{authError}</p>}

      {page === "main" ? (
        <section className="panel main-panel">
          <h1>AI Jira Test Plan Generator</h1>
          <form onSubmit={generate} className="prompt">
            <label htmlFor="issue">Jira issue ID</label>
            <input
              id="issue"
              value={issueId}
              onChange={(event) => setIssueId(event.target.value)}
              placeholder="QA-123"
              disabled={loading}
              required
            />
            <button type="submit" disabled={loading}>
              {loading ? "Generating..." : "Prompt (Jira Ticket)"}
            </button>
          </form>

          {loading && <div className="state">Loading Jira issue and generating test plan...</div>}
          {error && <div className="state error" role="alert">{error}</div>}
          {!loading && !plan && !error && <div className="state">Enter a Jira issue ID to begin.</div>}
          {plan && (
            <article className="result">
              {issue && (
                <div className="source">
                  Source: <a href={issue.sourceUrl} target="_blank" rel="noreferrer">{issue.key}</a>
                </div>
              )}
              <pre>{plan}</pre>
            </article>
          )}
        </section>
      ) : (
        <section className="panel settings-panel">
          <h1>Settings</h1>
          {statusError && <p className="state error settings-message" role="alert">{statusError}</p>}
          <div className="settings-card">
            <h2>JIRA Connection</h2>
            <label>Token <input value={status?.jira?.tokenConfigured ? "Configured" : "Not configured"} readOnly /></label>
            <label>Email <input value={status?.jira?.email || "Not configured"} readOnly /></label>
            <label>URL <input value={status?.jira?.baseUrl || "Not configured"} readOnly /></label>
            <button onClick={() => testEndpoint("/api/settings/test-jira")} disabled={testing}>
              {testing ? "Testing..." : "Test Connection"}
            </button>
          </div>
          <div className="settings-card">
            <h2>LLM Configuration</h2>
            <div className="provider">
              <span>Ollama Connection</span>
              <span>{status?.ai?.ollamaConfigured ? "Configured" : "Not configured"}</span>
              <span>Groq.com (API Key)</span>
              <span>{status?.ai?.configured ? "Configured" : "Not configured"}</span>
            </div>
            <button onClick={() => testEndpoint("/api/settings/test-ollama")} disabled={testing}>
              {testing ? "Testing..." : "Test Local LLM"}
            </button>
            <button onClick={() => testEndpoint("/api/settings/test-ai")} disabled={testing}>
              {testing ? "Testing..." : "Test Groq.com"}
            </button>
          </div>
          {testResult && (
            <p className={`state settings-message${testResult.error ? " error" : " success"}`} role="status">
              {testResult.message}
            </p>
          )}
        </section>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
