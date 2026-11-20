import express from "express";
import cors from "cors";
import { authConfigurationError, clearSessionCookie, createSessionToken, hasValidSession, matchesAppPassword, setSessionCookie } from "./auth.js";
import { getAuthConfig, getGroqConfig, getJiraConfig, getOllamaConfig } from "./config.js";

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");

function createRateLimiter(limit, windowMs) {
  const requests = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || "unknown";
    let entry = requests.get(key);

    if (!entry || entry.resetAt <= now) {
      if (requests.size >= 5000) {
        for (const [ip, bucket] of requests) {
          if (bucket.resetAt <= now) requests.delete(ip);
        }
      }
      if (requests.size >= 5000 && !entry) {
        return res.status(429).json({ error: "Too many requests. Try again later." });
      }
      entry = { count: 0, resetAt: now + windowMs };
      requests.set(key, entry);
    }

    entry.count += 1;
    res.setHeader("RateLimit-Limit", String(limit));
    res.setHeader("RateLimit-Remaining", String(Math.max(0, limit - entry.count)));
    res.setHeader("RateLimit-Reset", String(Math.ceil(entry.resetAt / 1000)));
    if (entry.count > limit) {
      res.setHeader("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({ error: "Too many requests. Try again later." });
    }
    next();
  };
}

app.use("/api", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "same-origin");
  next();
});
app.use("/api", cors({
  origin(origin, callback) {
    callback(null, Boolean(origin && getAuthConfig().allowedOrigins.includes(origin)));
  },
  credentials: true,
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"]
}));
app.use("/api", createRateLimiter(120, 60 * 1000));
app.use(express.json({ limit: "32kb" }));
app.use((error, _req, res, next) => {
  if (error.type === "entity.too.large") return res.status(413).json({ error: "Request body is too large." });
  if (error.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON request body." });
  next(error);
});

function requireAllowedOrigin(req, res, next) {
  const origin = req.get("origin");
  if (!origin || !getAuthConfig().allowedOrigins.includes(origin)) {
    return res.status(403).json({ error: "Request origin is not allowed." });
  }
  next();
}

app.get("/api/auth/session", (_req, res) => {
  const configurationError = authConfigurationError();
  if (configurationError) return res.status(503).json({ error: configurationError });
  res.json({ authenticated: hasValidSession(_req) });
});

app.post("/api/auth/login", createRateLimiter(5, 15 * 60 * 1000), requireAllowedOrigin, (req, res) => {
  const configurationError = authConfigurationError();
  if (configurationError) return res.status(503).json({ error: configurationError });
  if (typeof req.body?.password !== "string" || req.body.password.length > 1024) {
    return res.status(400).json({ error: "Enter the application password." });
  }
  if (!matchesAppPassword(req.body.password)) {
    return res.status(401).json({ error: "Invalid application password." });
  }
  setSessionCookie(res, createSessionToken());
  res.json({ authenticated: true });
});

app.use("/api", (req, res, next) => {
  const configurationError = authConfigurationError();
  if (configurationError) return res.status(503).json({ error: configurationError });
  if (!hasValidSession(req)) return res.status(401).json({ error: "Authentication required." });
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    return requireAllowedOrigin(req, res, next);
  }
  next();
});

app.post("/api/auth/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ authenticated: false });
});

function adfToText(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(adfToText).filter(Boolean).join("\n");
  if (typeof value !== "object") return "";
  const parts = [];
  if (value.text) parts.push(value.text);
  if (value.content) parts.push(adfToText(value.content));
  return parts.filter(Boolean).join(value.type === "text" ? "" : "\n");
}

function jiraError(status, body) {
  if (status === 401) return "Jira authentication failed. Check JIRA_EMAIL and JIRA_TOKEN.";
  if (status === 403) return "Jira denied access to this issue.";
  if (status === 404) return "Jira issue was not found.";
  const message = body?.errorMessages?.[0] || body?.error || "Jira request failed.";
  return String(message);
}

function jiraConfigurationError() {
  const jira = getJiraConfig();
  if (!jira.baseUrl) return "Jira base URL is not configured.";
  if (!jira.email || !jira.token) return "Jira credentials are not configured.";
  return "";
}

async function jiraFetch(url, options = {}) {
  const configurationError = jiraConfigurationError();
  if (configurationError) throw Object.assign(new Error(configurationError), { statusCode: 400 });
  const jira = getJiraConfig();
  const response = await fetch(url, {
    ...options,
    headers: { Accept: "application/json", Authorization: jira.authHeader, ...(options.headers || {}) }
  });
  const text = await response.text();
  let body = {};
  try { body = text ? JSON.parse(text) : {}; } catch { body = { message: text }; }
  if (!response.ok) throw Object.assign(new Error(jiraError(response.status, body)), { statusCode: response.status });
  return body;
}

async function getIssue(key) {
  const jira = getJiraConfig();
  const result = await jiraFetch(
    `${jira.baseUrl}/rest/api/3/issue/${encodeURIComponent(key)}?fields=*all`
  );
  const fields = result.fields || {};
  let acceptanceCriteria = "";
  for (const [fieldId, value] of Object.entries(fields)) {
    if (/acceptance|criterion/i.test(fieldId) && adfToText(value)) {
      acceptanceCriteria = adfToText(value);
      break;
    }
  }
  return {
    key: result.key,
    summary: fields.summary || "",
    description: adfToText(fields.description),
    acceptanceCriteria,
    issueType: fields.issuetype?.name || "",
    status: fields.status?.name || "",
    priority: fields.priority?.name || "",
    labels: Array.isArray(fields.labels) ? fields.labels : [],
    components: Array.isArray(fields.components) ? fields.components.map((item) => item.name).filter(Boolean) : [],
    sourceUrl: `${jira.baseUrl}/browse/${encodeURIComponent(result.key)}`
  };
}

function errorResponse(error, fallback) {
  const status = error.statusCode || 502;
  const message = error.statusCode ? error.message : fallback;
  return { status, message };
}

function normalizeIssueKey(value) {
  return String(value || "").trim().toUpperCase();
}

app.get("/api/config/status", (_req, res) => {
  const jira = getJiraConfig();
  const groq = getGroqConfig();
  const ollama = getOllamaConfig();
  res.json({
    jira: {
      configured: !jiraConfigurationError(),
      baseUrl: jira.baseUrl,
      email: jira.email ? `${jira.email.slice(0, 3)}***` : "",
      tokenConfigured: Boolean(jira.token)
    },
    ai: {
      configured: Boolean(groq.apiKey),
      provider: groq.apiKey ? "Groq" : "None",
      ollamaConfigured: Boolean(ollama.baseUrl)
    }
  });
});

app.post("/api/settings/test-jira", async (_req, res) => {
  const configurationError = jiraConfigurationError();
  if (configurationError) {
    return res.status(400).json({ error: configurationError });
  }
  try {
    const jira = getJiraConfig();
    await jiraFetch(`${jira.baseUrl}/rest/api/3/myself`);
    res.json({ ok: true, message: "Jira connection succeeded." });
  } catch (error) {
    const result = errorResponse(error, "Unable to reach Jira. Check the URL and network connection.");
    res.status(result.status).json({ error: result.message });
  }
});

app.post("/api/settings/test-ai", async (_req, res) => {
  const groq = getGroqConfig();
  if (!groq.apiKey) return res.status(400).json({ error: "Groq API key is not configured." });
  try {
    const response = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${groq.apiKey}` }
    });
    if (!response.ok) throw new Error("Groq connection failed.");
    res.json({ ok: true, message: "Groq connection succeeded." });
  } catch (error) {
    res.status(502).json({ error: "Unable to reach Groq. Check the API key and network connection." });
  }
});

app.post("/api/settings/test-ollama", async (_req, res) => {
  const ollama = getOllamaConfig();
  if (!ollama.baseUrl) return res.status(400).json({ error: "Ollama is not configured. Set OLLAMA_BASE_URL in .env." });
  try {
    const response = await fetch(`${ollama.baseUrl}/api/tags`);
    if (!response.ok) return res.status(502).json({ error: "Ollama connection failed." });
    res.json({ ok: true, message: "Ollama connection succeeded." });
  } catch {
    res.status(502).json({ error: "Unable to reach Ollama. Check its URL and network connection." });
  }
});

app.get("/api/issues/:key", async (req, res) => {
  const key = normalizeIssueKey(req.params.key);
  if (!/^[A-Z][A-Z0-9]{0,49}-\d{1,10}$/.test(key)) {
    return res.status(400).json({ error: "Enter a valid Jira issue ID, for example QA-123." });
  }
  try {
    res.json(await getIssue(key));
  } catch (error) {
    const result = errorResponse(error, "Unable to reach Jira. Check the URL and network connection.");
    res.status(result.status).json({ error: result.message });
  }
});

function fallbackPlan(issue) {
  const missing = "Insufficient information to determine.";
  const summary = issue.summary || missing;
  const description = issue.description || missing;
  const acceptance = issue.acceptanceCriteria || missing;
  return `# Test Plan — ${issue.key}: ${issue.summary || "Untitled"}

> Status: **DRAFT — pending human review.** Not approved until a QA owner signs off.

## 1. Scope & Objectives
- **In scope:** ${description}
- **Out of scope:** ${missing}
- **Objective:** ${acceptance !== missing ? "Verify the ticket's documented requirements and acceptance criteria." : missing}

## 2. Gaps & Questions for the author
| # | Area | Finding (⚠️/❌) | Question to author |
|---|------|----------------|--------------------|
| 1 | Requirements | ⚠️ Missing or unclear application details | Is the intended behavior fully documented? |
| 2 | Acceptance criteria | ${acceptance === missing ? "⚠️" : "✅"} | ${acceptance === missing ? "Please provide acceptance criteria." : "Please confirm the acceptance criteria are complete."} |

## 3. Test Scenarios
| ID | Priority | Type (pos/neg/boundary) | Scenario | Maps to (AC / gap) |
|---|---|---|---|---|
| TS-1 | P0 | pos | Proposed: verify the documented behavior: ${acceptance === missing ? missing : acceptance} | Acceptance criteria |
| TS-2 | P1 | neg | Proposed: verify invalid input or unsupported action handling. | Gap |

## 4. Test Data & Environment
- **Data:** ${missing}
- **Environment / flags:** ${missing}
- **Roles / permissions:** ${missing}

## 5. Risks & Assumptions
- **Assumptions made:** ${missing}
- **Risks:** Acceptance criteria or test environment details may be incomplete.

## 6. Entry / Exit criteria
- **Entry:** ${missing}
- **Exit:** ${missing}

## 7. Resource Allocation
${missing}

## 8. Timelines, Sprint Details
${missing}

---
## HUMAN REVIEW GATE
- **I assumed:** ${missing}
- **I could not confirm:** ${summary}
- **Open questions blocking sign-off:** Acceptance criteria, test environment, roles, entry/exit criteria, resources, and timelines.
- **Approve, or edit, before I write test cases / automation.

**Source:** ${issue.sourceUrl}`;
}

app.post("/api/generate", async (req, res) => {
  const key = normalizeIssueKey(req.body?.issueId || req.body?.issueKey);
  if (!/^[A-Z][A-Z0-9]{0,49}-\d{1,10}$/.test(key)) {
    return res.status(400).json({ error: "Enter a valid Jira issue ID, for example QA-123." });
  }
  try {
    const issue = await getIssue(key);
    console.log(`Generating test plan for Jira issue ${issue.key}`);

    let plan;
    const groq = getGroqConfig();
    if (groq.apiKey) {
      const prompt = `Create a test plan using this exact template structure and section order. Missing details must use exactly: "Insufficient information to determine." Proposed testing activities must be labeled Proposed. Do not invent requirements. Return Markdown only.

Template:
${fallbackPlan(issue)}

Jira source:
${JSON.stringify(issue, null, 2)}

Rules:
- Keep the exact headings 1 through 8 and HUMAN REVIEW GATE.
- Separate Jira facts from proposed testing activities.
- Preserve the source URL.`;
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${groq.apiKey}` },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          temperature: 0,
          messages: [
            { role: "system", content: "You are a QA test planning assistant. Never invent requirements." },
            { role: "user", content: prompt }
          ]
        })
      });
      if (response.ok) {
        const data = await response.json();
        plan = data.choices?.[0]?.message?.content;
      }
      if (typeof plan !== "string" || !plan.trim()) {
        plan = fallbackPlan(issue);
        console.warn(`Groq generation unavailable for ${issue.key}; using the deterministic Jira draft.`);
      }
    } else {
      plan = fallbackPlan(issue);
    }
    res.json({ issue, plan });
  } catch (error) {
    const result = errorResponse(error, "Unable to generate the test plan. Check your connection and try again.");
    res.status(result.status).json({ error: result.message });
  }
});

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

export default app;
