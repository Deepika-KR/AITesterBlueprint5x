import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { getAuthConfig } from "./config.js";

export const SESSION_COOKIE = "tp_session";
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

export function authConfigurationError() {
  const { appPassword, sessionSecret, allowedOrigins } = getAuthConfig();
  if (appPassword.length < 12) return "Application authentication is not configured.";
  if (Buffer.byteLength(sessionSecret, "utf8") < 32) return "Application authentication is not configured.";
  if (allowedOrigins.length === 0) return "Application origin is not configured.";
  return "";
}

function sign(payload, secret) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function safeEqual(left, right, secret) {
  const leftDigest = createHmac("sha256", secret).update(left).digest();
  const rightDigest = createHmac("sha256", secret).update(right).digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

export function matchesAppPassword(candidate) {
  const { appPassword, sessionSecret } = getAuthConfig();
  return safeEqual(String(candidate), appPassword, sessionSecret);
}

export function createSessionToken() {
  const { sessionSecret } = getAuthConfig();
  const expiry = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;
  const payload = `${expiry}.${randomBytes(16).toString("base64url")}`;
  return `${payload}.${sign(payload, sessionSecret)}`;
}

export function hasValidSession(req) {
  const { sessionSecret } = getAuthConfig();
  const cookieHeader = req.headers.cookie || "";
  const sessionCookie = cookieHeader.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  if (!sessionCookie) return false;

  const token = sessionCookie.slice(SESSION_COOKIE.length + 1);
  const [expiry, nonce, signature, ...rest] = token.split(".");
  if (!expiry || !nonce || !signature || rest.length || !/^\d+$/.test(expiry)) return false;
  if (Number(expiry) <= Math.floor(Date.now() / 1000)) return false;

  const payload = `${expiry}.${nonce}`;
  const expected = sign(payload, sessionSecret);
  return safeEqual(signature, expected, sessionSecret);
}

export function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie",
    `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}${secure}`);
}

export function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie",
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`);
}
