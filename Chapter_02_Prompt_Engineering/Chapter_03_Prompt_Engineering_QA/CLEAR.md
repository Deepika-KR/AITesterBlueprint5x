# CLEAR

Context - Act as an professional QA engineer with 15 years of experience.

Limits - Give test cases as per PRD

Examples - | Test Case ID | Test Category | Scenario Title | 
Preconditions | Execution Steps | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-VWO-001 | Functional (Negative) | Login Field Format Inline Error Validation | User is on the VWO Login page. | 1. Click into the Email field.<br>2. Type "invalid-email-format".<br>3. Click outside the input box to trigger a blur event. | An immediate inline validation message must appear reading: "Please enter a valid email address." The Submit button must remain disabled. |

Action - Write detailed test cases in JIRA format

Review - Also review the output file once done