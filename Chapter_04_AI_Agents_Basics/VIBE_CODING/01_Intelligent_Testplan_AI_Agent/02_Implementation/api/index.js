const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

const { testJiraConnection, getJiraIssue } = require('../src/backend/jiraService');
const { testLLMConnection, generateTestPlan } = require('../src/backend/testPlanGenerator');

// Hardcoded default fallback credentials as requested
const DEFAULT_CONFIG = {
  jiraBaseUrl: 'https://deepikakr10-1795091063666.atlassian.net/',
  jiraEmail: 'deepika.kr10@gmail.com',
  jiraToken: '',
  groqApiKey: '',
  ollamaUrl: 'http://localhost:11434',
  selectedLlm: 'groq', // Default to Groq for cloud deployment
  ollamaModel: 'llama3.2:latest',
  groqModel: 'llama-3.3-70b-versatile',
};

// Search and load .env if available
function loadEnv() {
  const possiblePaths = [
    path.resolve(__dirname, '../.env'),
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '../../../../.env'),
  ];

  for (const envPath of possiblePaths) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
      console.log(`[Env] Loaded environment from: ${envPath}`);
      return;
    }
  }
}

try {
  loadEnv();
} catch (e) {
  // Ignored in serverless
}

// Runtime configuration store
const runtimeConfig = {
  jiraBaseUrl: process.env.JIRA_BASE_URL || DEFAULT_CONFIG.jiraBaseUrl,
  jiraEmail: process.env.JIRA_EMAIL || DEFAULT_CONFIG.jiraEmail,
  jiraToken: process.env.JIRA_TOKEN || DEFAULT_CONFIG.jiraToken,
  groqApiKey: process.env.GROQ_API_KEY || DEFAULT_CONFIG.groqApiKey,
  ollamaUrl: process.env.OLLAMA_BASE_URL || DEFAULT_CONFIG.ollamaUrl,
  selectedLlm: process.env.SELECTED_LLM || DEFAULT_CONFIG.selectedLlm,
  ollamaModel: process.env.OLLAMA_MODEL || DEFAULT_CONFIG.ollamaModel,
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

// GET /api/config
app.get('/api/config', (req, res) => {
  res.json({
    jiraBaseUrl: runtimeConfig.jiraBaseUrl,
    jiraEmail: runtimeConfig.jiraEmail,
    isJiraTokenSet: Boolean(runtimeConfig.jiraToken),
    jiraTokenMasked: maskSecret(runtimeConfig.jiraToken),
    isGroqKeySet: Boolean(runtimeConfig.groqApiKey),
    groqKeyMasked: maskSecret(runtimeConfig.groqApiKey),
    ollamaUrl: runtimeConfig.ollamaUrl,
    ollamaModel: runtimeConfig.ollamaModel,
    groqModel: runtimeConfig.groqModel,
    selectedLlm: runtimeConfig.selectedLlm,
  });
});

// POST /api/config
app.post('/api/config', (req, res) => {
  const { jiraBaseUrl, jiraEmail, jiraToken, groqApiKey, ollamaUrl, selectedLlm, ollamaModel, groqModel } = req.body;

  if (jiraBaseUrl !== undefined) runtimeConfig.jiraBaseUrl = jiraBaseUrl.trim();
  if (jiraEmail !== undefined) runtimeConfig.jiraEmail = jiraEmail.trim();
  if (jiraToken && !jiraToken.includes('...')) runtimeConfig.jiraToken = jiraToken.trim();
  if (groqApiKey && !groqApiKey.includes('...')) runtimeConfig.groqApiKey = groqApiKey.trim();
  if (ollamaUrl !== undefined) runtimeConfig.ollamaUrl = ollamaUrl.trim();
  if (selectedLlm !== undefined) runtimeConfig.selectedLlm = selectedLlm;
  if (ollamaModel !== undefined) runtimeConfig.ollamaModel = ollamaModel;
  if (groqModel !== undefined) runtimeConfig.groqModel = groqModel;

  res.json({
    success: true,
    message: 'Configuration updated successfully.',
  });
});

// POST /api/test-jira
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
      message: `Successfully connected to Jira as ${result.displayName} (${result.emailAddress})`,
      data: result,
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message,
    });
  }
});

// POST /api/test-llm
app.post('/api/test-llm', async (req, res) => {
  const provider = req.body.provider || runtimeConfig.selectedLlm;
  const ollamaUrl = req.body.ollamaUrl || runtimeConfig.ollamaUrl;
  const ollamaModel = req.body.ollamaModel || runtimeConfig.ollamaModel;
  let groqApiKey = req.body.groqApiKey;
  if (!groqApiKey || groqApiKey.includes('...')) {
    groqApiKey = runtimeConfig.groqApiKey;
  }
  const groqModel = req.body.groqModel || runtimeConfig.groqModel;

  try {
    const result = await testLLMConnection({
      provider,
      ollamaUrl,
      ollamaModel,
      groqApiKey,
      groqModel,
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message,
    });
  }
});

// POST /api/generate-test-plan
app.post('/api/generate-test-plan', async (req, res) => {
  const { issueKey, provider } = req.body;

  if (!issueKey || !issueKey.trim()) {
    return res.status(400).json({
      success: false,
      error: 'Please provide a valid Jira issue ID (e.g. SAM1-1).',
    });
  }

  const cleanKey = issueKey.trim();

  if (!runtimeConfig.jiraBaseUrl || !runtimeConfig.jiraEmail || !runtimeConfig.jiraToken) {
    return res.status(400).json({
      success: false,
      error: 'Jira configuration is missing. Please check your credentials in the Settings page.',
    });
  }

  try {
    const issueData = await getJiraIssue(
      runtimeConfig.jiraBaseUrl,
      runtimeConfig.jiraEmail,
      runtimeConfig.jiraToken,
      cleanKey
    );

    const llmProvider = provider || runtimeConfig.selectedLlm;
    const planResult = await generateTestPlan(issueData, {
      provider: llmProvider,
      ollamaUrl: runtimeConfig.ollamaUrl,
      ollamaModel: runtimeConfig.ollamaModel,
      groqApiKey: runtimeConfig.groqApiKey,
      groqModel: runtimeConfig.groqModel,
    });

    res.json({
      success: true,
      issue: {
        key: issueData.key,
        summary: issueData.summary,
        issueType: issueData.issueType,
        status: issueData.status,
        priority: issueData.priority,
        project: issueData.project,
        assignee: issueData.assignee,
      },
      testPlan: planResult.testPlan,
      engine: planResult.provider,
      model: planResult.model,
    });
  } catch (err) {
    console.error(`[Generate] Error processing ${cleanKey}:`, err.message);
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});

module.exports = app;
