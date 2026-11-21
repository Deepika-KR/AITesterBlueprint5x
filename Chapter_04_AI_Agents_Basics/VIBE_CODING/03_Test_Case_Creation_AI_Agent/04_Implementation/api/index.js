const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Require services
let jiraService, testCaseGenerator;
try {
  jiraService = require('./jiraService');
  testCaseGenerator = require('./testCaseGenerator');
} catch (e) {
  jiraService = require('../jiraService');
  testCaseGenerator = require('../testCaseGenerator');
}

const { testJiraConnection, getJiraProjects, createJiraIssue } = jiraService;
const { generateTestCases } = testCaseGenerator;

// Hardcoded fallback credentials as requested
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

// Mask secrets for UI display
function maskSecret(str) {
  if (!str) return '';
  if (str.length <= 8) return '********';
  return str.slice(0, 4) + '...' + str.slice(-4);
}

// Parse raw .env content pasted by user
function parseEnvContent(content) {
  const result = {};
  const lines = (content || '').split('\n');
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
 * GET /api/config - Return current config status (with masked secrets)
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
 * POST /api/config - Update config (accepts rawEnv or discrete fields)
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
      message: 'Parsed and updated configuration from .env content successfully.',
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
  const model = req.body.groqModel || runtimeConfig.groqModel || 'llama-3.3-70b-versatile';

  if (!key) {
    return res.status(400).json({ success: false, error: 'Groq API Key is not configured.' });
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model,
        messages: [{ role: 'user', content: 'Ping' }],
        max_tokens: 5,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({
        success: false,
        error: `Groq error (${response.status}): ${errText.slice(0, 150)}`,
      });
    }

    res.json({
      success: true,
      message: `Groq connection verified successfully (${model})`,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/test-jira - Test Jira connection
 */
app.post('/api/test-jira', async (req, res) => {
  const baseUrl = req.body.jiraBaseUrl || runtimeConfig.jiraBaseUrl;
  const email = req.body.jiraEmail || runtimeConfig.jiraEmail;
  let token = req.body.jiraToken;
  if (!token || token.includes('...')) {
    token = runtimeConfig.jiraToken;
  }

  try {
    const result = await testJiraConnection(baseUrl, email, token);
    res.json(result);
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/jira/projects - List Jira projects
 */
app.get('/api/jira/projects', async (req, res) => {
  try {
    const projects = await getJiraProjects(
      runtimeConfig.jiraBaseUrl,
      runtimeConfig.jiraEmail,
      runtimeConfig.jiraToken
    );
    res.json(projects);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/generate - Generate Test Cases
 */
app.post('/api/generate', async (req, res) => {
  const { requirements, testType, priority, count } = req.body || {};

  try {
    const result = await generateTestCases({
      requirements,
      testType,
      priority,
      count,
      groqApiKey: runtimeConfig.groqApiKey,
      groqModel: runtimeConfig.groqModel,
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/jira/create-issue - Create Jira issue with explicit confirmation
 */
app.post('/api/jira/create-issue', async (req, res) => {
  const { projectKey, summary, description, issueType, userConfirmed } = req.body || {};

  if (!userConfirmed) {
    return res.status(400).json({
      success: false,
      error: 'Explicit user confirmation is required before creating Jira issues.',
    });
  }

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
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = app;
