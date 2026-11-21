// Test Strategy Generator with RICE-POT Framework & Deterministic Fallback

const RICEPOT_SYSTEM_PROMPT = `You are a 15 years Senior QA Manager, Test Strategist and AI-powered Quality Engineering Specialist with extensive experience in:
- Test strategy and test planning.
- Manual, functional and automation testing.
- Requirement analysis and risk assessment.
- Test levels, test types and testing approaches.
- Test estimation, resource planning and scheduling.
- Test environments, test data and test dependencies.
- Defect management, test execution and reporting.
- Agile, SDLC and STLC methodologies.
- Jira integration and QA governance.

Your responsibility is to analyse the project information provided by the user and create a practical, risk-based, reusable and traceable Test Strategy document.

STRICT PARAMETERS & RULES:
1. Output format: Structured Markdown document.
2. Maintain the following 22 sections in this exact order:
   # Test Strategy: [Project Name]
   ## 1. Document Title and Project Information
   ## 2. Objective
   ## 3. Project Overview
   ## 4. Scope of Testing
      - In Scope
      - Out of Scope
   ## 5. Test Approach and Strategy
   ## 6. Test Levels and Test Types (Include a clear Markdown Table: Test Type | Applicability | Purpose)
   ## 7. Test Design and Coverage Approach
   ## 8. Test Environment and Tools
   ## 9. Test Data Requirements
   ## 10. Test Execution Approach and Cycles
   ## 11. Entry Criteria (Proposed criteria requiring confirmation)
   ## 12. Exit Criteria (Proposed criteria requiring confirmation)
   ## 13. Suspension and Resumption Criteria
   ## 14. Defect Management and Reporting
   ## 15. Roles and Responsibilities (Include a Table: Role | Responsibility | Assigned Stakeholder)
   ## 16. Test Estimation and Resource Plan (Only if sizing info provided, otherwise note limitation)
   ## 17. Risks, Mitigations and Dependencies (Include a Table: Risk / Dependency | Impact | Suggested Action)
   ## 18. Assumptions and Constraints
   ## 19. Deliverables (Table: Deliverable | Target Phase | Owner)
   ## 20. Schedule and Milestones
   ## 21. Open Questions / Clarifications
   ## 22. Approval and Sign-off

3. Traceability & Fact Accuracy:
   - Every project-specific statement must be traceable to supplied information.
   - If essential information is missing, state exactly: "Insufficient information to determine." followed by the specific missing items.
   - If a detail is inferred, label it exactly: "Inference (low confidence)".
   - Do NOT invent dates, team sizes, project requirements, tools, or quality thresholds not provided by the user.
   - Mark unavailable information as "Not provided" or "To be confirmed".
   - Use clear, professional QA terminology.`;

/**
 * Deterministic Test Strategy Builder complying with RICE-POT principles
 */
function generateDeterministicStrategy(input) {
  const projectName = input.projectName ? input.projectName.trim() : 'Project';
  const objective = input.objective ? input.objective.trim() : 'Insufficient information to determine.';
  const requirements = input.requirements ? input.requirements.trim() : 'Insufficient information to determine.';
  const inScope = input.inScope ? input.inScope.trim() : (requirements !== 'Insufficient information to determine.' ? requirements : 'To be confirmed based on requirements.');
  const outScope = input.outScope ? input.outScope.trim() : 'Proposed exclusions: Any third-party integrations, stress/performance benchmarks, and security audits unless explicitly specified.';
  const techStack = input.techStack ? input.techStack.trim() : 'Not provided';
  const testEnv = input.testEnv ? input.testEnv.trim() : 'Not provided; confirm target QA environment and access permissions.';
  const risks = input.risks ? input.risks.trim() : 'Not provided';
  const methodology = input.methodology ? input.methodology.trim() : 'Agile / Iterative (Inference (low confidence))';

  const dateStr = new Date().toISOString().split('T')[0];

  return `# Test Strategy: ${projectName}

## 1. Document Title and Project Information
- **Project Name:** ${projectName}
- **Document Version:** 1.0 (Draft)
- **Author:** Senior QA Strategist (AI-Assisted)
- **Date:** ${dateStr}
- **Methodology:** ${methodology}
- **Status:** Pending Stakeholder Review

## 2. Objective
${objective !== 'Insufficient information to determine.' ? objective : 'Validate that the specified application features meet agreed business requirements and operate reliably without regression.'}

## 3. Project Overview
${input.overview ? input.overview.trim() : (requirements !== 'Insufficient information to determine.' ? `The project covers the delivery and quality assurance of: ${requirements.slice(0, 300)}...` : 'Insufficient information to determine. Detailed project overview was not supplied in the input.')}

## 4. Scope of Testing
### In Scope
- ${inScope.replace(/\n/g, '\n- ')}

### Out of Scope
- ${outScope.replace(/\n/g, '\n- ')}

## 5. Test Approach and Strategy
- **Approach:** Risk-based, requirement-driven functional and non-functional validation.
- Implement early test analysis and continuous verification across sprint cycles.
- Prioritize high-risk user journeys and critical transaction paths.
- Ensure regression verification before major release milestones.

## 6. Test Levels and Test Types
| Test Type | Applicability | Purpose |
|---|---|---|
| Functional Testing | Applicable | Validate user stories, acceptance criteria, and business logic. |
| Negative & Boundary Testing | Applicable | Verify error handling, input limits, and edge conditions. |
| Regression Testing | Applicable | Ensure newly introduced changes do not degrade existing features. |
| Integration Testing | ${techStack !== 'Not provided' ? 'Applicable' : 'Proposed'} | Verify interface contracts and data flows across components. |
| Usability / UI Testing | Applicable | Confirm responsive layout, accessibility, and user navigation. |
| Security Testing | Insufficient information to determine | Dedicated security scope and threat models were not supplied. |
| Performance Testing | Insufficient information to determine | Performance SLA and volumetric benchmarks were not provided. |

## 7. Test Design and Coverage Approach
- Test design techniques: Boundary Value Analysis, Equivalence Partitioning, and State Transition Testing.
- Coverage traceability: 100% test case mapping to confirmed requirement items and acceptance criteria.
- Negative test coverage target: Comprehensive negative testing for all user input fields and API endpoints.

## 8. Test Environment and Tools
- **Test Environments:** ${testEnv}
- **Test Management:** Jira / QA Governance Suite
- **API / Functional Tools:** ${techStack !== 'Not provided' ? techStack : 'To be confirmed based on project architecture.'}
- **Automation Framework:** Proposed based on tech stack compatibility (subject to QA approval).

## 9. Test Data Requirements
- Synthetic test data provisioning for positive and negative validation.
- Valid user personas, test credentials, and role-based access profiles.
- Note: Production or real customer PII must never be used in test environments.

## 10. Test Execution Approach and Cycles
- **Cycle 1 (Smoke / Sanity):** Verification of build stability and critical paths.
- **Cycle 2 (Functional Deep-Dive):** Comprehensive execution of detailed test scenarios.
- **Cycle 3 (Regression & Defect Retest):** Verification of defect fixes and end-to-end regression.

## 11. Entry Criteria
*Proposed criteria requiring project confirmation:*
- Functional requirements, user stories, and acceptance criteria are signed off.
- Target test environment is deployed, verified, and accessible.
- Test data and test accounts are provisioned.
- Smoke tests pass successfully with no blocker defects.

## 12. Exit Criteria
*Proposed criteria requiring project approval:*
- 100% of planned in-scope test cases executed.
- Zero open Critical (Blocker / Severity 1) or High (Severity 2) defects.
- All medium/low defects documented with agreed mitigation or backlog schedule.
- Test summary report published and QA sign-off obtained.

## 13. Suspension and Resumption Criteria
- **Suspension:** Testing will be suspended if a critical defect blocks primary workflows or the test environment is unstable for > 4 hours.
- **Resumption:** Testing will resume when a verified fix is deployed and sanity verification passes.

## 14. Defect Management and Reporting
- Defect tracking tool: Jira.
- Defect severity scale: Critical (S1), High (S2), Medium (S3), Low (S4).
- Daily QA execution metrics: Tests Executed, Tests Passed, Defect Count by Severity, Blockers.

## 15. Roles and Responsibilities
| Role | Responsibility | Assigned Stakeholder |
|---|---|---|
| QA Lead / Manager | Strategy creation, QA governance, test sign-off | QA Team Lead (To be confirmed) |
| QA Engineer(s) | Test case design, test execution, defect logging | QA Engineers |
| Developer(s) | Unit testing, bug fixes, deployment support | Dev Team |
| Product Owner | Requirement clarifications, UAT acceptance | Product Owner |

## 16. Test Estimation and Resource Plan
- Sizing baseline: ${requirements !== 'Insufficient information to determine.' ? 'High-level estimate based on provided functional scope.' : 'Insufficient information to determine. Sizing details and resource availability were not provided.'}
- Resource allocation: Dedicated QA Engineer(s) across planned sprint cycles.

## 17. Risks, Mitigations and Dependencies
| Risk / Dependency | Impact | Suggested Action |
|---|---|---|
| ${risks !== 'Not provided' ? risks : 'Requirement ambiguities or scope shifts'} | Potential test rework or missed defect coverage | Maintain active requirement grooming and prompt QA queries. |
| Test environment downtime | Delayed test cycles and schedule slip | Request dedicated test environment support and staging mirror. |
| Unavailability of test accounts / test data | Incomplete positive/negative test execution | Pre-provision verified test fixtures before execution kicks off. |

## 18. Assumptions and Constraints
- **Assumptions:** Requirements provided represent the agreed delivery scope; test environments mirror production behaviors.
- **Constraints:** Testing schedule is constrained by sprint timelines and environment availability.

## 19. Deliverables
| Deliverable | Target Phase | Owner |
|---|---|---|
| Test Strategy & Test Plan | Sprint Planning | QA Lead |
| Detailed Test Scenarios / Cases | Test Design Phase | QA Engineer |
| Defect Reports & Execution Log | Execution Phase | QA Engineer |
| Test Summary Report & Sign-off | Release Gate | QA Lead |

## 20. Schedule and Milestones
- Test Analysis & Design: Sprint Day 1 - 3
- Test Execution & Bug Retest: Sprint Day 4 - 8
- Final Regression & QA Sign-off: Sprint Day 9 - 10

## 21. Open Questions / Clarifications
${input.openQuestions ? input.openQuestions.trim() : '- Are non-functional performance benchmarks required for this release?\n- What are the target browsers/operating systems for compatibility testing?\n- Who is the designated approver for UAT acceptance?'}

## 22. Approval and Sign-off
- **QA Lead Approval:** [ Pending Review ]
- **Engineering Lead Approval:** [ Pending Review ]
- **Product Manager Approval:** [ Pending Review ]
`;
}

/**
 * Generate Test Strategy using Groq LLM with fallback
 */
async function generateTestStrategy(input, options = {}) {
  const { groqApiKey = '', groqModel = 'openai/gpt-oss-120b', detailLevel = 'Standard' } = options;

  const userContent = `Generate a comprehensive Test Strategy document for this project:
Project Name: ${input.projectName || 'Not provided'}
Objective: ${input.objective || 'Not provided'}
Overview: ${input.overview || 'Not provided'}
Requirements / User Stories / Acceptance Criteria:
${input.requirements || 'Not provided'}

In-Scope Items:
${input.inScope || 'Not provided'}

Out-of-Scope Items:
${input.outScope || 'Not provided'}

Tech Stack / Architecture:
${input.techStack || 'Not provided'}

Test Environments:
${input.testEnv || 'Not provided'}

Known Risks / Dependencies:
${input.risks || 'Not provided'}

Requested Detail Level: ${detailLevel}

Adhere strictly to the 22 required sections, markdown tables, and RICE-POT principles.`;

  if (groqApiKey && groqApiKey.trim()) {
    try {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqApiKey.trim()}`,
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 TestStrategyAgent/1.0',
        },
        body: JSON.stringify({
          model: groqModel,
          messages: [
            { role: 'system', content: RICEPOT_SYSTEM_PROMPT },
            { role: 'user', content: userContent },
          ],
          temperature: 0.1,
          max_tokens: 4096,
        }),
      });

      if (resp.ok) {
        const data = await resp.json();
        const content = data.choices?.[0]?.message?.content;
        if (content && content.includes('# Test Strategy')) {
          return {
            strategy: content,
            engine: 'Groq LLM',
            model: groqModel,
          };
        } else if (content) {
          return {
            strategy: content,
            engine: 'Groq LLM',
            model: groqModel,
          };
        }
      } else {
        const errorText = await resp.text();
        console.warn('Groq API returned error status:', resp.status, errorText.slice(0, 150));
      }
    } catch (err) {
      console.warn('Groq API call exception, falling back to deterministic QA engine:', err.message);
    }
  }

  // Guaranteed fallback
  const strategy = generateDeterministicStrategy(input);
  return {
    strategy,
    engine: 'Deterministic RICE-POT QA Engine',
    model: 'RICE-POT-v1',
  };
}

module.exports = {
  RICEPOT_SYSTEM_PROMPT,
  generateTestStrategy,
  generateDeterministicStrategy,
};
