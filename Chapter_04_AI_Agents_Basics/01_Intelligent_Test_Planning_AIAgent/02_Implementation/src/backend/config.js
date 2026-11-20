import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function findParentEnv(start) {
  let dir = start;
  while (true) {
    const candidate = path.join(dir, ".env");
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

export const envPath = findParentEnv(__dirname);
if (envPath) dotenv.config({ path: envPath });

export function getJiraConfig() {
  const baseUrl = (process.env.JIRA_BASE_URL || "").trim().replace(/\/+$/, "");
  const email = (process.env.JIRA_EMAIL || "").trim();
  const token = (process.env.JIRA_TOKEN || "").trim();
  const authHeader = email && token
    ? `Basic ${Buffer.from(`${email}:${token}`).toString("base64")}`
    : "";
  return { baseUrl, email, token, authHeader };
}

export function getGroqConfig() {
  return { apiKey: (process.env.GROQ_API_KEY || "").trim() };
}

export function getOllamaConfig() {
  return { baseUrl: (process.env.OLLAMA_BASE_URL || "").trim().replace(/\/+$/, "") };
}

export function getAuthConfig() {
  const allowedOrigins = (process.env.APP_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (process.env.VERCEL_URL) allowedOrigins.push(`https://${process.env.VERCEL_URL}`);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    allowedOrigins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  if (process.env.NODE_ENV !== "production") {
    allowedOrigins.push("http://127.0.0.1:5173", "http://localhost:5173");
  }

  return {
    appPassword: process.env.APP_PASSWORD || "",
    sessionSecret: process.env.SESSION_SECRET || "",
    allowedOrigins: [...new Set(allowedOrigins.map((value) => {
      try {
        return new URL(value).origin;
      } catch {
        return "";
      }
    }).filter(Boolean))]
  };
}
