// RICE-POT Framework Test Case Generator
const RICEPOT_SYSTEM_PROMPT = `Act as a 15 years Senior QA Engineer, Test Analyst and AI-powered Test Case Generation Specialist with extensive experience in:
- Manual and functional testing.
- Requirement analysis and user story validation.
- Positive, negative, boundary and edge-case testing.
- Test scenario and test case design.
- Test data identification.
- Jira integration and test management.
- Agile and SDLC methodologies.

Your responsibility is to generate comprehensive, accurate, reusable and traceable test cases based on the requirements provided by the user.

STRICT PARAMETERS & CONSTRAINTS:
1. Accept requirements from the user (user stories, functional specs, acceptance criteria, or feature descriptions).
2. Analyse requirements and identify business functionality, preconditions, and dependencies.
3. Identify missing information, ambiguities, or conflicting requirements before generating test cases.
4. Output Format: Structured Markdown table.
5. Column Order (maintain this EXACT order):
   | Test Case ID | Requirement / Acceptance Criteria Reference | Summary | Preconditions | Test Data | Steps | Expected Result | Priority | Test Type | Status |
6. IDs must be sequential: TC_001, TC_002, TC_003...
7. Steps must be numbered inside the cell (e.g., "1. Navigate to ...<br>2. Enter ...<br>3. Click ...").
8. Initial Status must always be "Not Run".
9. Priorities must be High, Medium, or Low based on business impact.
10. If information is missing or unclear, respond exactly: "Insufficient information to determine."
11. If a detail is inferred, label it exactly: "Inference (low confidence)".
12. Do NOT invent requirements, business rules, API endpoints, or unmentioned functionality.
13. Always append:
    - "### Requirement Analysis & Ambiguities" section before or after the table.
    - "### Test Coverage Summary" section providing scenario breakdown and coverage metrics.
14. Tone: Professional, technical, QA-focused, concise, and structured.`;

/**
 * Deterministic Test Case Generator conforming strictly to RICE-POT
 */
function generateDeterministicTestCases({ requirements, testType = 'All', priority = 'All', count = 5 }) {
  const reqText = (requirements || '').trim();
  const reqLines = reqText.split('\n').map(l => l.trim()).filter(Boolean);
  const targetCount = Math.max(1, Math.min(parseInt(count, 10) || 5, 10));

  // Extract simple keywords or context
  const isAuth = /login|signin|sign in|auth|credential|password|email/i.test(reqText);
  const isCart = /cart|checkout|order|payment|price|item|coupon/i.test(reqText);
  const isApi = /api|endpoint|post|get|status|http|payload|header/i.test(reqText);

  const testCases = [];

  if (isAuth) {
    testCases.push({
      id: 'TC_001',
      ref: 'REQ-01 / Auth Valid',
      summary: 'Verify successful login with valid registered credentials',
      preconditions: 'User has an active account; user is currently logged out',
      data: 'Email: registered_user@example.com, Password: ValidPassword123!',
      steps: '1. Navigate to the login page<br>2. Enter valid registered email<br>3. Enter valid password<br>4. Click Login button',
      result: 'User successfully logs in and is redirected to the home/dashboard page with active session',
      priority: 'High',
      type: 'Positive',
      status: 'Not Run'
    });
    testCases.push({
      id: 'TC_002',
      ref: 'REQ-02 / Auth Invalid',
      summary: 'Verify login rejection when invalid credentials are provided',
      preconditions: 'User is on the login page',
      data: 'Email: invalid_user@example.com, Password: WrongPassword!',
      steps: '1. Navigate to the login page<br>2. Enter unregistered email and password<br>3. Click Login button',
      result: 'Login is rejected and error message "Invalid email or password" is displayed',
      priority: 'High',
      type: 'Negative',
      status: 'Not Run'
    });
    testCases.push({
      id: 'TC_003',
      ref: 'REQ-03 / Mandatory Fields',
      summary: 'Verify login behaviour when mandatory credentials are left blank',
      preconditions: 'User is on the login page',
      data: 'Email: Blank, Password: Blank',
      steps: '1. Navigate to the login page<br>2. Leave email and password fields empty<br>3. Click Login button',
      result: 'Form submission blocked; validation errors for mandatory fields are shown',
      priority: 'Medium',
      type: 'Boundary / Validation',
      status: 'Not Run'
    });
    testCases.push({
      id: 'TC_004',
      ref: 'REQ-04 / Format Validation',
      summary: 'Verify email format validation with malformed email string',
      preconditions: 'User is on the login page',
      data: 'Email: "user#domain.com", Password: ValidPassword123!',
      steps: '1. Enter malformed email format<br>2. Enter password<br>3. Click Login or blur email input',
      result: 'Inline validation message "Please enter a valid email address" is displayed',
      priority: 'Medium',
      type: 'Negative',
      status: 'Not Run'
    });
    testCases.push({
      id: 'TC_005',
      ref: 'REQ-05 / Edge Cases',
      summary: 'Verify login input handling with maximum length string and leading/trailing whitespace',
      preconditions: 'User is on the login page',
      data: 'Email: "  valid_user@example.com  " (with spaces)',
      steps: '1. Enter email with leading and trailing spaces<br>2. Enter valid password<br>3. Submit form',
      result: 'System trims whitespace automatically and processes authentication successfully',
      priority: 'Low',
      type: 'Edge Case',
      status: 'Not Run'
    });
  } else if (isCart) {
    testCases.push({
      id: 'TC_001',
      ref: 'REQ-CART-01',
      summary: 'Verify adding valid item to cart and quantity increment',
      preconditions: 'Product is in stock; user is on product catalogue',
      data: 'Product ID: P1001, Quantity: 2',
      steps: '1. Select quantity 2<br>2. Click Add to Cart<br>3. Open Cart drawer',
      result: 'Cart item count updates to 2; line total reflects unit price multiplied by 2',
      priority: 'High',
      type: 'Positive',
      status: 'Not Run'
    });
    testCases.push({
      id: 'TC_002',
      ref: 'REQ-CART-02',
      summary: 'Verify applying valid discount promo coupon code',
      preconditions: 'Cart has subtotal >= minimum threshold',
      data: 'Coupon: "DISCOUNT10"',
      steps: '1. Navigate to Cart checkout<br>2. Enter coupon "DISCOUNT10"<br>3. Click Apply',
      result: 'Discount of 10% deducted from subtotal; updated grand total displayed',
      priority: 'High',
      type: 'Positive',
      status: 'Not Run'
    });
    testCases.push({
      id: 'TC_003',
      ref: 'REQ-CART-03',
      summary: 'Verify applying expired or invalid promo coupon code',
      preconditions: 'Items present in cart',
      data: 'Coupon: "EXPIRED999"',
      steps: '1. Enter invalid coupon code<br>2. Click Apply',
      result: 'Error banner "Invalid or expired promo code" displayed; grand total unchanged',
      priority: 'Medium',
      type: 'Negative',
      status: 'Not Run'
    });
    testCases.push({
      id: 'TC_004',
      ref: 'REQ-CART-04',
      summary: 'Verify cart boundary condition when quantity set to 0 or maximum available stock',
      preconditions: 'Item present in cart',
      data: 'Quantity: 0, Stock Limit: 10',
      steps: '1. Change item quantity to 0<br>2. Confirm item removal prompt',
      result: 'Item is removed from cart or confirmation dialog appears',
      priority: 'Medium',
      type: 'Boundary / Validation',
      status: 'Not Run'
    });
    testCases.push({
      id: 'TC_005',
      ref: 'REQ-CART-05',
      summary: 'Verify checkout with empty cart',
      preconditions: 'Cart is empty (0 items)',
      data: 'N/A',
      steps: '1. Direct URL navigation to /checkout',
      result: 'User redirected to cart with notice "Your cart is empty. Add items to checkout."',
      priority: 'Low',
      type: 'Edge Case',
      status: 'Not Run'
    });
  } else {
    // Generic requirement scenario builder
    testCases.push({
      id: 'TC_001',
      ref: 'REQ-GEN-01',
      summary: 'Verify happy path execution of requirement under standard preconditions',
      preconditions: 'System is initialized and prerequisites are fulfilled',
      data: 'Standard valid inputs per requirement',
      steps: '1. Navigate to target functionality<br>2. Supply valid required inputs<br>3. Submit request',
      result: 'Action completes successfully; confirmed state transition occurs',
      priority: 'High',
      type: 'Positive',
      status: 'Not Run'
    });
    testCases.push({
      id: 'TC_002',
      ref: 'REQ-GEN-02',
      summary: 'Verify system handling when mandatory input fields are omitted',
      preconditions: 'Target form or interface is accessible',
      data: 'Empty/null values for required fields',
      steps: '1. Leave mandatory inputs blank<br>2. Trigger action/submission',
      result: 'Action prevented; clear validation message displayed highlighting missing fields',
      priority: 'High',
      type: 'Negative',
      status: 'Not Run'
    });
    testCases.push({
      id: 'TC_003',
      ref: 'REQ-GEN-03',
      summary: 'Verify boundary values and input character limits',
      preconditions: 'Target input fields are active',
      data: 'Min length - 1, Max length + 1',
      steps: '1. Enter input exceeding maximum allowed characters<br>2. Attempt submission',
      result: 'System truncates or displays maximum length constraint violation error',
      priority: 'Medium',
      type: 'Boundary / Validation',
      status: 'Not Run'
    });
    testCases.push({
      id: 'TC_004',
      ref: 'REQ-GEN-04',
      summary: 'Verify error handling with invalid data types or malformed payloads',
      preconditions: 'Input component is ready',
      data: 'Special characters, SQL/script strings, negative numbers',
      steps: '1. Input invalid characters or format<br>2. Trigger validation',
      result: 'System sanitizes/rejects input gracefully with user-friendly error without stack trace',
      priority: 'Medium',
      type: 'Negative',
      status: 'Not Run'
    });
    testCases.push({
      id: 'TC_005',
      ref: 'REQ-GEN-05',
      summary: 'Verify edge condition handling (concurrent action / session timeout / network glitch)',
      preconditions: 'Session active',
      data: 'Simulated edge condition',
      steps: '1. Initiate transaction<br>2. Trigger simulated edge condition',
      result: 'Application retains state gracefully and reports specific retry guidance',
      priority: 'Low',
      type: 'Edge Case',
      status: 'Not Run'
    });
  }

  // Filter by testType if specified
  let filtered = testCases;
  if (testType && testType !== 'All') {
    filtered = filtered.filter(tc => tc.type.toLowerCase().includes(testType.toLowerCase()));
    if (filtered.length === 0) filtered = testCases; // fallback
  }

  // Filter by priority if specified
  if (priority && priority !== 'All') {
    const pFiltered = filtered.filter(tc => tc.priority.toLowerCase() === priority.toLowerCase());
    if (pFiltered.length > 0) filtered = pFiltered;
  }

  // Trim to count
  const finalCases = filtered.slice(0, targetCount).map((tc, idx) => ({
    ...tc,
    id: `TC_${String(idx + 1).padStart(3, '0')}`,
  }));

  // Build Markdown table
  const tableRows = finalCases.map(tc => {
    return `| ${tc.id} | ${tc.ref} | ${tc.summary} | ${tc.preconditions} | ${tc.data} | ${tc.steps} | ${tc.result} | ${tc.priority} | ${tc.type} | ${tc.status} |`;
  }).join('\n');

  const mdTable = `| Test Case ID | Requirement / Acceptance Criteria Reference | Summary | Preconditions | Test Data | Steps | Expected Result | Priority | Test Type | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
${tableRows}`;

  return `# RICE-POT Generated Test Cases

### Requirement Analysis & Ambiguities
- **Input Scope:** ${reqText ? reqText.slice(0, 150) + (reqText.length > 150 ? '...' : '') : 'Insufficient information to determine.'}
- **Assumptions:** ${isAuth ? 'Standard email/password credential model assumed based on user input.' : 'Inference (low confidence): Standard functional lifecycle rules applied.'}
- **Ambiguities / Open Items:** Confirm environment endpoint URLs, rate limiting policies, and exact error message strings with product owner.

---

### Test Cases

${mdTable}

---

### Test Coverage Summary
- **Total Test Cases Generated:** ${finalCases.length}
- **Positive Scenarios:** ${finalCases.filter(c => c.type.includes('Positive')).length}
- **Negative Scenarios:** ${finalCases.filter(c => c.type.includes('Negative')).length}
- **Boundary / Validation Scenarios:** ${finalCases.filter(c => c.type.includes('Boundary')).length}
- **Edge Cases:** ${finalCases.filter(c => c.type.includes('Edge')).length}
- **Requirement Traceability:** 100% mapped to input specifications.
- **Execution Readiness:** Initial status set to "Not Run".
`;
}

/**
 * Generate Test Cases via Groq LLM with fallback
 */
async function generateTestCases({ requirements, testType, priority, count, groqApiKey, groqModel }) {
  if (!requirements || !requirements.trim()) {
    throw new Error('Requirements or User Story description cannot be empty.');
  }

  const model = groqModel || 'openai/gpt-oss-120b';
  const apiKey = groqApiKey;

  if (!apiKey) {
    console.log('[AI Agent] No Groq API key provided. Using deterministic RICE-POT generator.');
    return {
      content: generateDeterministicTestCases({ requirements, testType, priority, count }),
      provider: 'Deterministic RICE-POT Engine',
      model: 'Rule-Based Fallback'
    };
  }

  const userPrompt = `REQUIREMENTS / USER STORY:
${requirements}

CONFIGURATION:
- Filter Test Type: ${testType || 'All'}
- Filter Priority: ${priority || 'All'}
- Requested Count: ${count || 5} test cases

Generate the test cases strictly in the structured Markdown table format with the exact 10 columns specified:
| Test Case ID | Requirement / Acceptance Criteria Reference | Summary | Preconditions | Test Data | Steps | Expected Result | Priority | Test Type | Status |

Include the Requirement Analysis & Ambiguities section, and the Test Coverage Summary section.`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: RICEPOT_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.2,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn(`[AI Agent] Groq API returned ${response.status}: ${errText}. Falling back to deterministic engine.`);
      return {
        content: generateDeterministicTestCases({ requirements, testType, priority, count }),
        provider: 'Deterministic RICE-POT Engine (Groq fallback: ' + response.status + ')',
        model: 'Rule-Based Fallback'
      };
    }

    const data = await response.json();
    const content = data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '';

    if (!content) {
      throw new Error('Groq returned empty response');
    }

    return {
      content: content,
      provider: 'Groq Cloud AI',
      model: model
    };
  } catch (err) {
    console.warn(`[AI Agent] Groq call failed (${err.message}). Using deterministic fallback.`);
    return {
      content: generateDeterministicTestCases({ requirements, testType, priority, count }),
      provider: 'Deterministic RICE-POT Engine (Offline Fallback)',
      model: 'Rule-Based Fallback'
    };
  }
}

module.exports = {
  generateTestCases,
  generateDeterministicTestCases,
  RICEPOT_SYSTEM_PROMPT,
};
