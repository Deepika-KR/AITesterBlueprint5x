# Step 5 - Prompt Review Checklist (make prompts generic)

- [ ] No hard-coded URLs: replaced with `<url>`
- [ ] No hard-coded names, IDs, emails, passwords, tokens, or API keys
- [ ] No company or project names: use `{{APP_NAME}}`
- [ ] Tool, language, and framework are variables (`{{TOOL}}`, `{{LANGUAGE}}`)
- [ ] Output format is explicit (table, Gherkin, JSON, etc.)
- [ ] Constraints and limits are stated (count, scope, "do not assume")
- [ ] A fallback is included: "If information is missing, ask me before proceeding"
- [ ] Tested at least once on two different projects
- [ ] Peer reviewed by one QA team member
