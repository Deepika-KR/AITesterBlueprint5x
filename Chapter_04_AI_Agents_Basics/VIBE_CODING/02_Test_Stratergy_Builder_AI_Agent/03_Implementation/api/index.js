const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Require services from current or src/backend
let jiraService, strategyGenerator;
try {
  jiraService = require('./jiraService');
  strategyGenerator = require('./strategyGenerator');
} catch (e) {
  jiraService = require('../src/backend/jiraService');
  strategyGenerator = require('../src/backend/strategyGenerator');
}

const { testJiraConnection, getJiraProjects, getJiraIssue, createJiraIssue } = jiraService;
const { generateTestStrategy } = strategyGenerator;

// Hardcoded default fallback credentials as requested
const DEFAULT_CONFIG = {
  jiraBaseUrl: 'https://deepikakr10-1795091063666.atlassian.net/',
  jiraEmail: 'deepika.kr10@gmail.com',
  jiraToken: '',
  groqApiKey: '',
  groqModel: 'openai/gpt-oss-120b',
};

// Search and load .env if available
function loadEnv() {
  const possiblePaths = [
    path.resolve(__dirname, '../.env'),
    path.resolve(__dirname, '../../../../.env'),
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '../../../../.env'),
    'c:/Development/AITesterBlueprint5x/.env',
  ];

  for (const envPath of possiblePaths) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
      console.log(`[Env] Loaded environment configuration from: ${envPath}`);
      return;
    }
  }
}

try {
  loadEnv();
} catch (e) {
  // Ignored in serverless
}

// Runtime configuration store with hardcoded defaults
const runtimeConfig = {
  jiraBaseUrl: process.env.JIRA_BASE_URL || DEFAULT_CONFIG.jiraBaseUrl,
  jiraEmail: process.env.JIRA_EMAIL || DEFAULT_CONFIG.jiraEmail,
  jiraToken: process.env.JIRA_TOKEN || DEFAULT_CONFIG.jiraToken,
  groqApiKey: process.env.GROQ_API_KEY || DEFAULT_CONFIG.groqApiKey,
  groqModel: process.env.GROQ_MODEL || DEFAULT_CONFIG.groqModel,
};

const app = express();

app.use(cors());
app.use(express.json());

// Mask secret for UI
function maskSecret(str) {
  if (!str) return '';
  if (str.length <= 8) return '********';
  return str.slice(0, 4) + '...' + str.slice(-4);
}

// Parse raw .env content
function parseEnvContent(content) {
  const result = {};
  const lines = content.split('\n');
  for (let line of lines) {
    line = line.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx !== -1) {
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      result[key] = val;
    }
  }
  return result;
}

/**
 * GET /api/config - Return current config status
 */
app.get('/api/config', (req, res) => {
  res.json({
    jiraBaseUrl: runtimeConfig.jiraBaseUrl,
    jiraEmail: runtimeConfig.jiraEmail,
    isJiraTokenSet: Boolean(runtimeConfig.jiraToken),
    jiraTokenMasked: maskSecret(runtimeConfig.jiraToken),
    isGroqKeySet: Boolean(runtimeConfig.groqApiKey),
    groqKeyMasked: maskSecret(runtimeConfig.groqApiKey),
    groqModel: runtimeConfig.groqModel,
  });
});

/**
 * POST /api/config - Update config (accepts fields or rawEnv)
 */
app.post('/api/config', (req, res) => {
  const { rawEnv, jiraBaseUrl, jiraEmail, jiraToken, groqApiKey, groqModel } = req.body || {};

  if (rawEnv && typeof rawEnv === 'string') {
    const parsed = parseEnvContent(rawEnv);
    if (parsed.JIRA_BASE_URL) runtimeConfig.jiraBaseUrl = parsed.JIRA_BASE_URL;
    if (parsed.JIRA_EMAIL) runtimeConfig.jiraEmail = parsed.JIRA_EMAIL;
    if (parsed.JIRA_TOKEN) runtimeConfig.jiraToken = parsed.JIRA_TOKEN;
    if (parsed.GROQ_API_KEY) runtimeConfig.groqApiKey = parsed.GROQ_API_KEY;
    if (parsed.GROQ_MODEL) runtimeConfig.groqModel = parsed.GROQ_MODEL;

    return res.json({
      success: true,
      message: 'Parsed and updated configuration from raw .env successfully.',
      isJiraTokenSet: Boolean(runtimeConfig.jiraToken),
      isGroqKeySet: Boolean(runtimeConfig.groqApiKey),
      groqModel: runtimeConfig.groqModel,
    });
  }

  if (jiraBaseUrl !== undefined) runtimeConfig.jiraBaseUrl = jiraBaseUrl.trim();
  if (jiraEmail !== undefined) runtimeConfig.jiraEmail = jiraEmail.trim();
  if (jiraToken && !jiraToken.includes('...')) runtimeConfig.jiraToken = jiraToken.trim();
  if (groqApiKey && !groqApiKey.includes('...')) runtimeConfig.groqApiKey = groqApiKey.trim();
  if (groqModel !== undefined) runtimeConfig.groqModel = groqModel.trim();

  res.json({
    success: true,
    message: 'Configuration updated successfully.',
    isJiraTokenSet: Boolean(runtimeConfig.jiraToken),
    isGroqKeySet: Boolean(runtimeConfig.groqApiKey),
    groqModel: runtimeConfig.groqModel,
  });
});

/**
 * POST /api/test-groq - Test Groq API connection
 */
app.post('/api/test-groq', async (req, res) => {
  let key = req.body.groqApiKey;
  if (!key || key.includes('...')) {
    key = runtimeConfig.groqApiKey;
  }
  const model = req.body.groqModel || runtimeConfig.groqModel || 'openai/gpt-oss-120b';

  if (!key) {
    return res.status(400).json({ success: false, error: 'Groq API Key is not configured.' });
  }

  try {
    const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 TestStrategyAgent/1.0',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: 'Ping' }],
        max_tokens: 5,
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Groq responded with status ${resp.status}: ${errText.slice(0, 150)}`);
    }

    res.json({
      success: true,
      message: `Groq connected successfully using model: ${model}`,
      model,
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/test-jira - Test Jira connection
 */
app.post('/api/test-jira', async (req, res) => {
  const url = req.body.jiraBaseUrl || runtimeConfig.jiraBaseUrl;
  const email = req.body.jiraEmail || runtimeConfig.jiraEmail;
  let token = req.body.jiraToken;
  if (!token || token.includes('...')) {
    token = runtimeConfig.jiraToken;
  }

  try {
    const result = await testJiraConnection(url, email, token);
    res.json({
      success: true,
      message: `Connected successfully to Jira as ${result.displayName} (${result.emailAddress})`,
      user: result,
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/jira/projects - List available Jira projects
 */
app.get('/api/jira/projects', async (req, res) => {
  try {
    const projects = await getJiraProjects(runtimeConfig.jiraBaseUrl, runtimeConfig.jiraEmail, runtimeConfig.jiraToken);
    res.json({ success: true, projects });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/jira/fetch-issue - Retrieve issue info from Jira
 */
app.post('/api/jira/fetch-issue', async (req, res) => {
  const { issueKey } = req.body || {};
  if (!issueKey) {
    return res.status(400).json({ success: false, error: 'Issue Key is required' });
  }

  try {
    const issue = await getJiraIssue(runtimeConfig.jiraBaseUrl, runtimeConfig.jiraEmail, runtimeConfig.jiraToken, issueKey);
    res.json({ success: true, issue });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/generate-strategy - Generate full Test Strategy
 */
app.post('/api/generate-strategy', async (req, res) => {
  const input = req.body || {};
  const { detailLevel } = input;

  try {
    const result = await generateTestStrategy(input, {
      groqApiKey: runtimeConfig.groqApiKey,
      groqModel: runtimeConfig.groqModel,
      detailLevel: detailLevel || 'Standard',
    });

    res.json({
      success: true,
      strategy: result.strategy,
      engine: result.engine,
      model: result.model,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/jira/create-issue - Create Jira issue/task with strategy
 */
app.post('/api/jira/create-issue', async (req, res) => {
  const { projectKey, summary, description, issueType } = req.body || {};

  try {
    const result = await createJiraIssue(
      runtimeConfig.jiraBaseUrl,
      runtimeConfig.jiraEmail,
      runtimeConfig.jiraToken,
      {
        projectKey,
        summary,
        description,
        issueType: issueType || 'Task',
      }
    );
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

module.exports = app;
