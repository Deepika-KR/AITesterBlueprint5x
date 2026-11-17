# QA Daily Task Prompts

Top 5 daily QA tasks converted into reusable, generic prompt templates using four frameworks: **RICE POT, CLEAR, CRISP, STAR**.

## Repo structure

| File | Purpose |
|---|---|
| `task-list.md` | Step 1 - the 5 tasks noted down |
| `prompts.md` | Steps 2-3 - all prompts as templates (5 tasks x 4 frameworks) |
| `prompt-review-checklist.md` | Step 5 - checklist used to make prompts generic |
| `share-with-team.md` | Step 6 - message to share with the QA team |

## How to use
1. Open `prompts.md` and pick the task and framework.
2. Copy the template and replace every `{{PLACEHOLDER}}` and `<url>`.
3. Paste into your AI tool and review the output before using it.

## Placeholder conventions
- `<url>`: application, API doc, Jira, or repo link
- `{{UPPER_CASE}}`: any value you supply (feature name, stack, environment)

## Framework cheat sheet
| Framework | Stands for | Best for |
|---|---|---|
| RICE POT | Role, Instruction, Context, Example, Parameters, Output, Tone | Detailed, structured deliverables |
| CLEAR | Context, Limits, Examples, Action, Review | Quick prompts with self-review |
| CRISP | Context, Role, Instruction, Style, Parameters (format) | Balanced day-to-day prompts |
| STAR | Situation, Task, Action, Result | Scenario-driven tasks |

## Contributing
Raise a PR with a new task or an improved prompt. Never commit real credentials, customer data, or company-specific URLs.
