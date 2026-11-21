# Intelligent Jira Test Plan AI Agent

A lightweight React & Node.js application that accepts a Jira Issue ID (e.g. `SAM1-1`), retrieves its requirements, descriptions, and metadata directly from the Jira REST API, and generates a structured QA Test Plan conforming strictly to the RICE-POT QA test plan template.

---

## 📸 Architecture & Design

The application directly mirrors the design specification:
- **Main Page (Left)**:
  - **Reply with Test Plan**: Rich rendered Markdown output (with copy and download capabilities).
  - **Prompt (JIRA Ticket)**: Direct input for Jira issue key with quick-select options.
- **Settings Page (Right)**:
  - **JIRA Connection**: Token, Email, URL inputs with live "Test Connection" button.
  - **LLM Configuration**: Local Ollama or Groq.com integration with connection test buttons.

---

## 🚀 Prerequisites

- **Node.js**: v18+ (tested on Node.js v26.13)
- **NPM**: v9+ (tested on npm 12.2)
- **Jira Account**: Jira Cloud instance URL, Email ID, and Atlassian API Token.
- **AI Engine (Optional)**:
  - **Local**: Ollama installed and running (`ollama run llama3.2` or `ollama run gemma3:1b`).
  - **Cloud**: Groq API Key (`GROQ_API_KEY`).
  - *Note: If no LLM is running, the agent automatically uses an intelligent deterministic QA test plan generator that guarantees exact adherence to the template.*

---

## ⚙️ Configuration & Environment

The backend automatically searches and loads configuration from:
1. `.env` file in the repository root (`c:\Development\AITesterBlueprint5x\.env`).
2. `.env` file in the current folder (`02_Implementation/.env`).
3. `config.md` if available.

### Environment Variables (.env)
```env
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_EMAIL=your-email@example.com
JIRA_TOKEN=your-atlassian-api-token
GROQ_API_KEY=gsk_your_groq_api_key_here
OLLAMA_BASE_URL=http://localhost:11434
PORT=3000
```

---

## 📦 Installation & Running

1. **Navigate to the implementation folder:**
   ```bash
   cd c:\Development\AITesterBlueprint5x\Chapter_04_AI_Agents_Basics\VIBE_CODING\01_Intelligent_Testplan_AI_Agent\02_Implementation
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the server:**
   ```bash
   npm start
   ```

4. **Open in browser:**
   Open [http://localhost:3000](http://localhost:3000)

---

## 🧪 Verification Performed

1. **Jira API Connection**: Verified with live Jira Cloud endpoint. Successfully authenticated as `deepika.kr10@gmail.com`.
2. **Issue Retrieval**: Successfully verified retrieval of live Jira issues `SAM1-1` ("Implement User Authentication") and `SAM1-2` ("Implement Market Analysis Tools").
3. **Template Compliance**: Output strictly implements the 8-section RICE-POT template from `01_plan/TestPlan_Template.md` including the mandatory `HUMAN REVIEW GATE`.
4. **Missing Information Policy**: Populates missing or unconfirmed items with `"Insufficient information to determine."` and inferred items with `"Inference (low confidence)"`.
5. **Security**: Tokens and credentials stay securely on the backend; frontend receives only masked previews.

---

## ⚠️ Limitations & Notes
- This tool is strictly read-only and never modifies or creates Jira issues.
- When LLMs take longer than 10 seconds or are offline, the agent falls back gracefully to the deterministic QA rule-based generator to prevent blocking.
