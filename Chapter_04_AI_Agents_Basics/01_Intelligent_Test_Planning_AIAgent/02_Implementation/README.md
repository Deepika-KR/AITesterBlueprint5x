# Jira Test Plan Generator

## Run

Prerequisites: Node.js 18+.

```powershell
Set-Location -LiteralPath .\Chapter_04_AI_Agents_Basics\01_Intelligent_Test_Planning_AIAgent\02_Implementation
npm run install:all
npm run dev
```

Open `http://127.0.0.1:5173`.

Build the frontend from `02_Implementation` with `npm run build`. If your terminal is at the repository root, run:

```powershell
npm --prefix .\Chapter_04_AI_Agents_Basics\01_Intelligent_Test_Planning_AIAgent\02_Implementation run build
```

The backend loads the first `.env` found by walking up from [src/backend](./src/backend). In this repository it loads the parent `.env` at `C:\Users\Deepika\OneDrive\Documents\AITesterBlueprint5x\.env`. All Jira routes read `JIRA_BASE_URL`, `JIRA_EMAIL`, and `JIRA_TOKEN` through the same `config.js` module. Keep credentials out of source control.

Set `APP_PASSWORD` (at least 12 characters) and `SESSION_SECRET` (at least 32 bytes) to enable sign-in. Set `APP_ORIGIN` to the exact allowed frontend origin; multiple origins may be comma-separated. Vercel deployment and production origins are also recognized from Vercel's system environment variables.

## Use

Enter a Jira issue ID such as `QA-123`, then select **Prompt (Jira Ticket)**. Open **Settings** to verify Jira and Groq configuration.

If Groq is not configured, the app creates a deterministic draft from the Jira issue and template. It labels proposed tests and marks missing details as **“Insufficient information to determine.”**

## Verification and limitations

The frontend build and local backend can be checked without sending requests to Jira or Groq. Live integration checks require valid credentials and network access. The plan follows `../01_Plan/TestPlan_Template.md`.
Run backend security and route tests with `npm test --prefix src/backend` from `02_Implementation`.

## Vercel

The project includes Vercel configuration for the static frontend and serverless API. Import this folder (`02_Implementation`) as the Vercel project root. Add `APP_PASSWORD`, `SESSION_SECRET`, `APP_ORIGIN`, `JIRA_BASE_URL`, `JIRA_EMAIL`, `JIRA_TOKEN`, and optional `GROQ_API_KEY` under **Project Settings → Environment Variables**; never upload or commit `.env`. Redeploy after configuring them. The Ollama connection test requires a publicly reachable Ollama server; a developer machine's local Ollama instance is not reachable from Vercel.

API requests require the shared application password and use a signed, HttpOnly, SameSite session cookie. CORS is restricted to configured application origins. Basic in-memory request limits reset when serverless instances restart or scale; enable Vercel Firewall/rate limiting for stronger distributed protection.
