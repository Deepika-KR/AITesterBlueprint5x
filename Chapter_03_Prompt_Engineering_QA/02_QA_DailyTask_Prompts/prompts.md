# QA Daily Task Prompts (Generic Templates)

Replace every `{{PLACEHOLDER}}` and `<url>` before use. Each task is given in four frameworks.

---

## Task 1: Test Case Generation

### RICE POT
```
Role: You are a senior QA engineer with expertise in {{DOMAIN}} applications.
Instruction: Generate test cases for the user story below.
Context: Application: {{APP_NAME}} (<url>). Environment: {{ENVIRONMENT}}. User story: {{USER_STORY}}. Acceptance criteria: {{ACCEPTANCE_CRITERIA}}.
Example: TC_001 | Verify login with valid credentials | Precondition: user registered | Steps: 1) Open <url> 2) Enter valid data 3) Submit | Expected: user lands on dashboard | Priority: High | Type: Positive
Parameters: Cover positive, negative, boundary, and edge cases. Maximum {{NUMBER}} test cases. Do not assume features not stated.
Output: Markdown table with columns ID, Title, Precondition, Steps, Expected Result, Priority, Type.
Tone: Precise and professional. If information is missing, list your questions first.
```

### CLEAR
```
Context: Write test cases for {{FEATURE_NAME}} on <url>.
Limits: Order them as positive, negative, boundary, then edge cases.
Examples: Use this story: {{USER_STORY}}. Output a table with ID, Title, Steps, Expected Result, Priority. Max {{NUMBER}} cases.
Action: If acceptance criteria are missing, state your assumptions before the table.
Review: After the table, list scenarios you may have missed and any ambiguities in the story.   
```

### CRISP
```
Context: {{APP_NAME}} is a {{APP_TYPE}} application at <url>. The story is: {{USER_STORY}}.
Role: Act as a QA analyst focused on {{FOCUS_AREA}}.
Instruction: Create detailed test cases from the story.
Style: Include negative, boundary, and accessibility cases. Reference acceptance criteria: {{ACCEPTANCE_CRITERIA}}.
Parameters: Output as {{FORMAT: table / Gherkin / CSV}}, maximum {{NUMBER}} cases.
```

### STAR
```
Situation: Our team is testing {{FEATURE_NAME}} in {{APP_NAME}} (<url>). Story: {{USER_STORY}}. Release date: {{DATE}}.
Task: Produce a complete set of test cases covering functional and non-functional behaviour.
Action: Analyse the acceptance criteria, identify equivalence classes and boundaries, then write cases ordered by priority.
Result: A {{FORMAT}} test suite ready to import into {{TEST_MANAGEMENT_TOOL}}, with a coverage summary at the end.
```

---

## Task 2: Bug Report Writing

### RICE POT
```
Role: You are a QA engineer who writes clear, developer-friendly defect reports.
Instruction: Convert my raw observation into a formal bug report.
Context: Application: {{APP_NAME}} (<url>). Build/version: {{BUILD}}. Environment: {{ENVIRONMENT}}. Browser/device: {{BROWSER_DEVICE}}. Observation: {{RAW_NOTES}}. Logs: {{LOGS}}.
Example: Title: [Checkout] Order total not updated after removing item | Severity: Major | Steps: 1) ... 2) ... | Expected: ... | Actual: ...
Parameters: Do not guess root cause. Mark anything unknown as "Needs confirmation". Suggest severity and priority with a one-line reason.
Output: Title, Environment, Preconditions, Steps to Reproduce, Expected Result, Actual Result, Severity, Priority, Attachments needed.
Tone: Factual and neutral, no blame.
```

### CLEAR
```
Context: Turn these notes into a bug report: {{RAW_NOTES}}.
Limits: Use the sections Title, Environment, Steps, Expected, Actual, Severity, Priority.
Example: App {{APP_NAME}} at <url>, build {{BUILD}}. Steps must be numbered and reproducible by someone new to the app.
Action: If details are missing, ask up to {{NUMBER}} clarifying questions first.
Review: End with a check that the report is reproducible, free of assumptions, and has a clear title.
```

### CRISP
```
Context: Defect found while testing {{FEATURE_NAME}} in {{APP_NAME}} (<url>), build {{BUILD}}.
Role: Senior QA writing for developers.
Instruction: Write a defect report from: {{RAW_NOTES}}.
Style: Include environment, reproduction rate ({{RATE}}), and impact on users. No speculation on cause.
Parameters: Output in {{TOOL: Jira / Azure DevOps / GitHub Issues}} format.
```

### STAR
```
Situation: While running {{TEST_TYPE}} testing on {{FEATURE_NAME}} at <url> (build {{BUILD}}), I saw: {{RAW_NOTES}}.
Task: Document this as a defect developers can act on without asking me questions.
Action: Structure the facts, write reproducible steps, separate expected from actual behaviour, and rate severity and priority.
Result: A {{TOOL}}-ready bug report with a clear title and list of attachments to include.
```

---

## Task 3: Test Data Generation

### RICE POT
```
Role: You are a test data specialist.
Instruction: Generate test data for the form/API described below.
Context: Application: {{APP_NAME}} (<url>). Fields and rules: {{FIELD_RULES}}.
Example: Field: age | Rule: integer 18-60 | Valid: 18, 35, 60 | Invalid: 17, 61, "abc", empty
Parameters: Use only synthetic data. No real personal data. Include valid, invalid, boundary, special-character, and empty values. {{NUMBER}} rows per field.
Output: {{FORMAT: CSV / JSON / table}} with columns Field, Value, Category, Expected Result.
Tone: Concise.
```

### CLEAR
```
Concise: Generate test data for {{FIELD_RULES}}.
Limits: Group by valid, invalid, boundary, special characters.
Examples: Synthetic data only; output as {{FORMAT}}; {{NUMBER}} values per category.
Action: If a rule is ambiguous, list your assumption beside it.
Review: Finish by listing categories you did not cover.
```

### CRISP
```
Context: Testing {{FEATURE_NAME}} at <url> with these rules: {{FIELD_RULES}}.
Role: Data-driven test analyst.
Instruction: Create a data set for positive and negative testing.
Style: Include boundary values, SQL/script injection strings, unicode, and max-length inputs. Locale: {{LOCALE}}.
Parameters: {{FORMAT}} file, ready to feed into {{TOOL}}.
```

### STAR
```
Situation: We need data to test {{FEATURE_NAME}} (<url>) which accepts: {{FIELD_RULES}}.
Task: Prepare a reusable data set for manual and automated runs.
Action: Apply equivalence partitioning and boundary value analysis for every field, then add security-oriented inputs.
Result: A {{FORMAT}} data set with a category and expected outcome per row, containing no real personal data.
```

---

## Task 4: Automation Script Creation

### RICE POT
```
Role: You are a test automation engineer experienced in {{TOOL}} with {{LANGUAGE}}.
Instruction: Convert the manual test steps below into an automated script.
Context: Application under test: <url>. Test steps: {{MANUAL_STEPS}}. Framework: {{FRAMEWORK, e.g. Page Object Model + TestNG/Pytest}}.
Example: Locator style: prefer data-testid, then role/label, then CSS; avoid absolute XPath.
Parameters: Use explicit waits, no hard sleeps, no hard-coded credentials (read from {{CONFIG_SOURCE}}), meaningful assertions, and comments on key steps.
Output: Page class, test class, and a short run instruction.
Tone: Clean, maintainable code.
```

### CLEAR
```
Context: Automate these steps with {{TOOL}} and {{LANGUAGE}}: {{MANUAL_STEPS}}.
Limits: Provide page objects first, then tests, then setup notes.
Examples: Target <url>. Use explicit waits, externalised test data, and one assertion focus per test.
Action: If a locator cannot be determined, use a placeholder and explain how to find it.
Review: Review your own code for flakiness, duplication, and missing assertions, then list improvements.
```

### CRISP
```
Context: Regression suite for {{APP_NAME}} at <url> using {{FRAMEWORK}}.
Role: SDET.
Instruction: Write an automated test for: {{MANUAL_STEPS}}.
Style: Follow Page Object Model, parameterise data, add reporting hooks, and avoid hard-coded values.
Parameters: Code blocks per file with file names, followed by a 3-line run guide.
```

### STAR
```
Situation: The manual scenario "{{SCENARIO_NAME}}" on <url> is repeated every release and costs {{HOURS}} hours.
Task: Automate it reliably with {{TOOL}} and {{LANGUAGE}}.
Action: Break the steps into page actions, create reusable methods, add waits and assertions, and externalise data.
Result: A stable, CI-ready script plus notes on how to run it in {{CI_TOOL}}.
```

---

## Task 5: Test Summary Report

### RICE POT
```
Role: You are a QA lead reporting to non-technical stakeholders.
Instruction: Create a test summary report from the data below.
Context: Project: {{PROJECT_NAME}}. Release: {{RELEASE}}. Cycle: {{DATES}}. Execution data: {{RESULTS_DATA}}. Defects: {{DEFECT_DATA}}. Dashboard: <url>.
Example: Overall status: AMBER | Pass rate: 92% | Open critical defects: 1 | Recommendation: Go with conditions
Parameters: Use only the numbers supplied. Do not invent metrics. Highlight risks and blockers.
Output: Executive summary, execution metrics table, defect summary by severity, risks, recommendation (Go / No-Go / Conditional).
Tone: Clear, confident, brief.
```

### CLEAR
```
Context: Summarise testing for {{RELEASE}} in one page.
Limits: Order as status, metrics, defects, risks, recommendation.
Examples: Use only this data: {{RESULTS_DATA}} and {{DEFECT_DATA}}. Link to the dashboard at <url>.
Action: Produce a 3-line version for executives and a detailed version for the team.
Review: Verify that totals add up and flag any inconsistent numbers.
```

### CRISP
```
Context: End of test cycle for {{PROJECT_NAME}}, release {{RELEASE}}.
Role: QA manager.
Instruction: Write the test summary report.
Style: Include pass/fail/blocked counts, defect leakage, open defects by severity, scope not tested, and risks.
Parameters: {{FORMAT: Markdown / email / slide bullets}}, maximum {{WORD_LIMIT}} words.
```

### STAR
```
Situation: Testing for {{RELEASE}} of {{PROJECT_NAME}} finished on {{DATE}} with results: {{RESULTS_DATA}}.
Task: Tell stakeholders whether the release is ready.
Action: Analyse pass rate, defect trends, and untested areas, then assess risk against exit criteria: {{EXIT_CRITERIA}}.
Result: A concise report with a clear Go / No-Go / Conditional recommendation and supporting evidence.
```
