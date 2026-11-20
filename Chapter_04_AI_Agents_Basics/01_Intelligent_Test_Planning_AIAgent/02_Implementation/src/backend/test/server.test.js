import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { after, before, test } from "node:test";

process.env.APP_PASSWORD = randomBytes(24).toString("base64url");
process.env.SESSION_SECRET = randomBytes(48).toString("base64url");
process.env.APP_ORIGIN = "http://127.0.0.1:5173";
process.env.JIRA_BASE_URL = "https://jira.example.test";
process.env.JIRA_EMAIL = "test@example.test";
process.env.JIRA_TOKEN = randomBytes(24).toString("base64url");
process.env.GROQ_API_KEY = randomBytes(24).toString("base64url");

const app = (await import("../server.js")).default;
const vercelHandler = (await import("../../../api/[...path].js")).default;
const server = createServer(vercelHandler);
let baseUrl;

before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("Vercel catch-all exports the Express app", () => {
  assert.equal(vercelHandler, app);
});

test("API routes require authentication", async () => {
  const response = await fetch(`${baseUrl}/api/config/status`);
  assert.equal(response.status, 401);
});

test("login rejects disallowed origins and passwords", async () => {
  const blocked = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://untrusted.example" },
    body: JSON.stringify({ password: process.env.APP_PASSWORD })
  });
  assert.equal(blocked.status, 403);

  const rejected = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: process.env.APP_ORIGIN },
    body: JSON.stringify({ password: "incorrect-password" })
  });
  assert.equal(rejected.status, 401);
});

test("valid login protects the session and does not expose backend secrets", async () => {
  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: process.env.APP_ORIGIN },
    body: JSON.stringify({ password: process.env.APP_PASSWORD })
  });
  assert.equal(login.status, 200);
  const setCookie = login.headers.get("set-cookie");
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Strict/);
  const cookie = setCookie.split(";", 1)[0];

  const status = await fetch(`${baseUrl}/api/config/status`, {
    headers: { Cookie: cookie }
  });
  assert.equal(status.status, 200);
  const body = await status.text();
  for (const secret of [process.env.APP_PASSWORD, process.env.SESSION_SECRET, process.env.JIRA_TOKEN, process.env.GROQ_API_KEY]) {
    assert.equal(body.includes(secret), false);
  }
});

test("authenticated API validates issue IDs and rejects oversized JSON", async () => {
  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: process.env.APP_ORIGIN },
    body: JSON.stringify({ password: process.env.APP_PASSWORD })
  });
  const cookie = login.headers.get("set-cookie").split(";", 1)[0];
  const headers = {
    "Content-Type": "application/json",
    Origin: process.env.APP_ORIGIN,
    Cookie: cookie
  };

  const invalidIssue = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers,
    body: JSON.stringify({ issueId: "invalid" })
  });
  assert.equal(invalidIssue.status, 400);

  const oversized = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers,
    body: JSON.stringify({ issueId: "KAN-4", padding: "x".repeat(40 * 1024) })
  });
  assert.equal(oversized.status, 413);
});
