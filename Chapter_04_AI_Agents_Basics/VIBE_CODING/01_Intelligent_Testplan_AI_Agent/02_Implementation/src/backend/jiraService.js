// Jira Service - Handles Jira REST API integration
const path = require('path');

/**
 * Helper to extract plain text from Atlassian Document Format (ADF)
 */
function extractTextFromADF(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'text') return node.text || '';
  if (Array.isArray(node.content)) {
    return node.content.map(extractTextFromADF).join(node.type === 'paragraph' ? '\n' : ' ');
  }
  return '';
}

/**
 * Test connection to Jira instance
 */
async function testJiraConnection(baseUrl, email, token) {
  if (!baseUrl || !email || !token) {
    throw new Error('Missing Jira Base URL, Email, or API Token');
  }

  const cleanUrl = baseUrl.replace(/\/+$/, '');
  const authHeader = 'Basic ' + Buffer.from(`${email}:${token}`).toString('base64');

  const response = await fetch(`${cleanUrl}/rest/api/3/myself`, {
    headers: {
      Authorization: authHeader,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Jira authentication failed (${response.status}): ${errorText.slice(0, 150)}`);
  }

  const data = await response.json();
  return {
    success: true,
    displayName: data.displayName || 'Jira User',
    emailAddress: data.emailAddress || email,
    accountId: data.accountId,
  };
}

/**
 * Retrieve Jira Issue by Key or ID
 */
async function getJiraIssue(baseUrl, email, token, issueKey) {
  if (!issueKey || !issueKey.trim()) {
    throw new Error('Jira Issue ID or Key is required');
  }

  const cleanKey = issueKey.trim().toUpperCase();
  const cleanUrl = baseUrl.replace(/\/+$/, '');
  const authHeader = 'Basic ' + Buffer.from(`${email}:${token}`).toString('base64');

  // Try API v2 first for maximum compatibility with text fields, then v3
  let response = await fetch(`${cleanUrl}/rest/api/2/issue/${cleanKey}`, {
    headers: {
      Authorization: authHeader,
      Accept: 'application/json',
    },
  });

  if (!response.ok && response.status === 404) {
    // Try v3
    response = await fetch(`${cleanUrl}/rest/api/3/issue/${cleanKey}`, {
      headers: {
        Authorization: authHeader,
        Accept: 'application/json',
      },
    });
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(`Issue "${cleanKey}" was not found in Jira. Verify the key and project permissions.`);
    }
    if (response.status === 401 || response.status === 403) {
      throw new Error(`Jira access denied (${response.status}). Verify your API token and email permissions.`);
    }
    const errText = await response.text();
    throw new Error(`Jira API error (${response.status}): ${errText.slice(0, 150)}`);
  }

  const issueData = await response.json();
  const fields = issueData.fields || {};

  // Extract description
  let description = '';
  if (typeof fields.description === 'string') {
    description = fields.description;
  } else if (fields.description && typeof fields.description === 'object') {
    description = extractTextFromADF(fields.description);
  }

  // Extract acceptance criteria if present in customfields
  let acceptanceCriteria = '';
  for (const [key, value] of Object.entries(fields)) {
    if (key.startsWith('customfield_') && value) {
      const textVal = typeof value === 'string' ? value : extractTextFromADF(value);
      if (textVal && (textVal.toLowerCase().includes('acceptance') || textVal.toLowerCase().includes('given') || textVal.toLowerCase().includes('scenario'))) {
        acceptanceCriteria += (acceptanceCriteria ? '\n' : '') + textVal;
      }
    }
  }

  return {
    key: issueData.key,
    id: issueData.id,
    summary: fields.summary || 'Insufficient information to determine.',
    description: description.trim() || 'Insufficient information to determine.',
    acceptanceCriteria: acceptanceCriteria.trim() || null,
    issueType: fields.issuetype?.name || 'Story',
    status: fields.status?.name || 'Open',
    priority: fields.priority?.name || 'Medium',
    project: fields.project?.name || fields.project?.key || 'Insufficient information to determine.',
    labels: fields.labels || [],
    components: (fields.components || []).map((c) => c.name),
    assignee: fields.assignee?.displayName || 'Unassigned',
    creator: fields.creator?.displayName || 'Insufficient information to determine.',
    created: fields.created,
  };
}

module.exports = {
  testJiraConnection,
  getJiraIssue,
};
