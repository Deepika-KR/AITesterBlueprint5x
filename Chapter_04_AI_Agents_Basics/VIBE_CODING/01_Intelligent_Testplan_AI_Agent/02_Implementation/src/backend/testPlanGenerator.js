// Test Plan Generator - Conforms to RICE-POT and TestPlan_Template.md

const TEMPLATE_SYSTEM_PROMPT = `
You are a senior full-stack QA automation architect.
You generate deterministic, professional QA test plans from Jira issue details.

Hard constraints:
1. Use the EXACT markdown template provided below. Do not rename, skip, reorder, or add any headers.
2. Every factual statement must be traceable to the provided Jira issue content.
3. If information is missing or unclear, write EXACTLY: "Insufficient information to determine."
4. If a detail is inferred, label it EXACTLY: "Inference (low confidence)".
5. Propose testing activities as proposals, never as established requirements.
6. Do NOT invent APIs, feature toggles, environment names, or acceptance criteria.

EXACT TEMPLATE TO FOLLOW:
# Test Plan — <JIRA-KEY>: <title>

> Status: **DRAFT — pending human review.** Not approved until a QA owner signs off.

## 1. Scope & Objectives
- **In scope:** <items>
- **Out of scope:** <items>
- **Objective:** what "tested" means for this ticket.

## 2. Gaps & Questions for the author
| # | Area | Finding (⚠️/❌) | Question to author |
|---|------|----------------|--------------------|
| 1 | <Area> | ⚠️ <Finding> | <Question> |

## 3. Test Scenarios
| ID | Priority | Type (pos/neg/boundary) | Scenario | Maps to (AC / gap) |
|----|----------|-------------------------|----------|--------------------|
| TS-1 | P0 | Positive | <Scenario> | <AC or gap> |

## 4. Test Data & Environment
- **Data:** <data requirements or "Insufficient information to determine.">
- **Environment / flags:** <environment or "Insufficient information to determine.">
- **Roles / permissions:** <roles or "Insufficient information to determine.">

## 5. Risks & Assumptions
- **Assumptions made:** <assumptions or "Insufficient information to determine.">
- **Risks:** <risks or "Insufficient information to determine.">

## 6. Entry / Exit criteria
- **Entry:** <entry criteria>
- **Exit:** <exit criteria>

## 7. Resource Allocation
<allocated resources or "Insufficient information to determine.">

## 8. Timelines, Sprint Details
<timeline or "Insufficient information to determine.">

---
## HUMAN REVIEW GATE
- **I assumed:** <summary of assumptions>
- **I could not confirm:** <summary of unconfirmed items>
- **Open questions blocking sign-off:** <summary of blocking questions>
- **Approve, or edit, before I write test cases / automation.**
`;

/**
 * Generate a strict deterministic test plan from Jira Issue data (rule-based fallback/guarantee)
 */
function generateDeterministicPlan(issue) {
  const key = issue.key || 'JIRA-UNKNOWN';
  const summary = issue.summary || 'Insufficient information to determine.';
  const desc = issue.description || '';
  const ac = issue.acceptanceCriteria || '';

  // Parse key elements from description
  const lines = desc.split('\n').map((l) => l.trim()).filter(Boolean);
  const tasks = lines.filter((l) => l.startsWith('-') || l.startsWith('*') || /^\d+\./.test(l));

  let inScopeList = '';
  if (tasks.length > 0) {
    inScopeList = tasks.map((t) => `  - Verification of: ${t.replace(/^[-*\d.]+\s*/, '')}`).join('\n');
  } else if (desc && desc !== 'Insufficient information to determine.') {
    inScopeList = `  - Verification of requirement: ${desc.slice(0, 150)}...`;
  } else {
    inScopeList = '  - Insufficient information to determine.';
  }

  // Generate test scenarios based on available requirements
  const scenarios = [];
  let sId = 1;

  // Positive baseline scenario
  scenarios.push({
    id: `TS-${sId++}`,
    priority: 'P0',
    type: 'Positive',
    scenario: `Verify core functional flow for '${summary}' under normal valid conditions.`,
    mapsTo: 'AC-1 (Baseline)',
  });

  // Additional scenarios based on extracted items
  if (tasks.length > 0) {
    tasks.slice(0, 3).forEach((task) => {
      const cleanTask = task.replace(/^[-*\d.]+\s*/, '');
      scenarios.push({
        id: `TS-${sId++}`,
        priority: 'P1',
        type: 'Positive',
        scenario: `Validate functionality: ${cleanTask}`,
        mapsTo: `Ticket Task Specification`,
      });
    });
  }

  // Negative scenario
  scenarios.push({
    id: `TS-${sId++}`,
    priority: 'P1',
    type: 'Negative',
    scenario: `Verify system error handling, validation, and recovery when invalid input or failure occurs during: ${summary}.`,
    mapsTo: 'Gaps & Error Handling',
  });

  // Boundary scenario
  scenarios.push({
    id: `TS-${sId++}`,
    priority: 'P2',
    type: 'Boundary',
    scenario: `Verify boundary data limits, timeouts, and state transitions for '${summary}'.`,
    mapsTo: 'Inference (low confidence)',
  });

  const scenarioRows = scenarios
    .map((s) => `| ${s.id} | ${s.priority} | ${s.type} | ${s.scenario} | ${s.mapsTo} |`)
    .join('\n');

  return `# Test Plan — ${key}: ${summary}

> Status: **DRAFT — pending human review.** Not approved until a QA owner signs off.

## 1. Scope & Objectives
- **In scope:**
${inScopeList}
- **Out of scope:**
  - Automated performance/stress testing (unless explicitly commissioned).
  - Production deployments and end-user access management.
- **Objective:** what "tested" means for this ticket:
  - Validate that '${summary}' satisfies all specified functional requirements and error handling criteria without regressions in existing systems.

## 2. Gaps & Questions for the author
| # | Area | Finding (⚠️/❌) | Question to author |
|---|------|----------------|--------------------|
| 1 | Acceptance Criteria | ${ac ? '⚠️ Partially specified' : '❌ Missing explicit acceptance criteria in ticket'} | ${ac ? 'Can you confirm boundary condition expectations?' : 'Could the product owner provide explicit Given/When/Then acceptance criteria for this story?'} |
| 2 | Target Environment | ⚠️ Insufficient information to determine. | Which target staging/pre-prod environment and build pipeline should QA execute these tests on? |
| 3 | Authorization/Roles | ⚠️ Insufficient information to determine. | Are there specific user roles, access policies, or permissions required to exercise this feature? |

## 3. Test Scenarios
| ID | Priority | Type (pos/neg/boundary) | Scenario | Maps to (AC / gap) |
|----|----------|-------------------------|----------|--------------------|
${scenarioRows}

## 4. Test Data & Environment
- **Data:**
  - Valid and invalid test credentials / input payloads representing standard and edge-case profiles.
- **Environment / flags:**
  - Insufficient information to determine.
- **Roles / permissions:**
  - Insufficient information to determine.

## 5. Risks & Assumptions
- **Assumptions made:**
  - Assuming standard API and web interface conventions apply where specifications are unspecified (Inference (low confidence)).
- **Risks:**
  - Unclear or missing acceptance criteria may lead to rework or misaligned test coverage.

## 6. Entry / Exit criteria
- **Entry:**
  - Development build deployed to QA environment with release notes referencing ${key}.
  - Unit tests passing in CI/CD pipeline.
- **Exit:**
  - 100% of P0 and P1 test scenarios executed with zero unresolved blocking defects.
  - Test summary and QA sign-off recorded.

## 7. Resource Allocation
- QA Automation Engineer / Test Lead: Assigned QA owner.

## 8. Timelines, Sprint Details
- Sprint Details: Insufficient information to determine.

---
## HUMAN REVIEW GATE
- **I assumed:** Standard system behavior where field requirements were not documented in ticket ${key}.
- **I could not confirm:** Specific environment configuration, feature flag names, and exact role-based authorization requirements.
- **Open questions blocking sign-off:** Confirmation of explicit acceptance criteria and target deployment environments.
- **Approve, or edit, before I write test cases / automation.**
`;
}

/**
 * Test LLM Provider Connection
 */
async function testLLMConnection({ provider, ollamaUrl, ollamaModel, groqApiKey, groqModel }) {
  if (provider === 'ollama') {
    const url = (ollamaUrl || 'http://localhost:11434').replace(/\/+$/, '');
    const model = ollamaModel || 'llama3.2:latest';
    try {
      const resp = await fetch(`${url}/api/tags`, { signal: AbortSignal.timeout(4000) });
      if (!resp.ok) {
        throw new Error(`Ollama service responded with status ${resp.status}`);
      }
      const data = await resp.json();
      const availableModels = (data.models || []).map((m) => m.name);
      return {
        success: true,
        provider: 'ollama',
        models: availableModels,
        message: `Connected to Ollama. Models available: ${availableModels.join(', ') || 'None found'}`,
      };
    } catch (err) {
      throw new Error(`Ollama connection failed: ${err.message}`);
    }
  } else if (provider === 'groq') {
    if (!groqApiKey) {
      throw new Error('Groq API Key is not configured.');
    }
    const model = groqModel || 'llama-3.3-70b-versatile';
    try {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: 'Ping' }],
          max_tokens: 5,
        }),
        signal: AbortSignal.timeout(6000),
      });

      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(`Groq API responded with status ${resp.status}: ${text.slice(0, 120)}`);
      }
      return {
        success: true,
        provider: 'groq',
        message: `Connected to Groq (${model}) successfully.`,
      };
    } catch (err) {
      throw new Error(`Groq connection failed: ${err.message}`);
    }
  } else {
    throw new Error(`Unknown LLM provider: ${provider}`);
  }
}

/**
 * Generate Test Plan using configured LLM or intelligent deterministic fallback
 */
async function generateTestPlan(issueData, options = {}) {
  const { provider = 'ollama', ollamaUrl = 'http://localhost:11434', ollamaModel = 'llama3.2:latest', groqApiKey = '', groqModel = 'llama-3.3-70b-versatile' } = options;

  const userPrompt = `
Generate the test plan for this retrieved Jira issue:
Issue Key: ${issueData.key}
Summary: ${issueData.summary}
Issue Type: ${issueData.issueType}
Status: ${issueData.status}
Priority: ${issueData.priority}
Description:
${issueData.description}

Acceptance Criteria:
${issueData.acceptanceCriteria || 'Insufficient information to determine.'}
`;

  // Try LLM if configured
  if (provider === 'groq' && groqApiKey) {
    try {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: groqModel,
          messages: [
            { role: 'system', content: TEMPLATE_SYSTEM_PROMPT },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.1,
        }),
        signal: AbortSignal.timeout(12000),
      });

      if (resp.ok) {
        const data = await resp.json();
        const content = data.choices?.[0]?.message?.content;
        if (content && content.includes('# Test Plan')) {
          return { testPlan: content, provider: 'groq', model: groqModel };
        }
      }
    } catch (err) {
      console.warn('Groq generation failed or timed out, falling back to deterministic generation:', err.message);
    }
  } else if (provider === 'ollama') {
    try {
      const url = (ollamaUrl || 'http://localhost:11434').replace(/\/+$/, '');
      const resp = await fetch(`${url}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: ollamaModel,
          system: TEMPLATE_SYSTEM_PROMPT,
          prompt: userPrompt,
          stream: false,
          options: { temperature: 0.1 },
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (resp.ok) {
        const data = await resp.json();
        if (data.response && data.response.includes('# Test Plan')) {
          return { testPlan: data.response, provider: 'ollama', model: ollamaModel };
        }
      }
    } catch (err) {
      console.warn('Ollama generation timed out or unavailable, using deterministic QA plan:', err.message);
    }
  }

  // Deterministic QA Plan guaranteed fallback
  const plan = generateDeterministicPlan(issueData);
  return {
    testPlan: plan,
    provider: 'deterministic-qa-engine',
    model: 'RICE-POT-v1',
  };
}

module.exports = {
  generateTestPlan,
  testLLMConnection,
  generateDeterministicPlan,
};
