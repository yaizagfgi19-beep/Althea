import crypto from "node:crypto";
import type { Request, Response } from "express";

const DEMO_COOKIE_NAME = "althea_demo_reception";
const DEMO_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

// Las credenciales demo viven solo en Secrets. Si faltan, la demo queda desactivada.
function getDemoCredentials(): { username: string; password: string } | null {
  const username = process.env.ALTHEA_DEMO_USER?.trim().toLowerCase();
  const password = process.env.ALTHEA_DEMO_PASSWORD;
  return username && password ? { username, password } : null;
}

function getSigningKey(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET must be set to sign demo sessions");
  }
  return secret;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// La firma incluye las credenciales: al cambiarlas se invalidan las sesiones abiertas.
function signPayload(payload: string): string {
  const credentials = getDemoCredentials();
  if (!credentials) throw new Error("Demo access is not configured");
  return crypto
    .createHmac("sha256", getSigningKey())
    .update(JSON.stringify([payload, credentials.username, credentials.password]))
    .digest("base64url");
}

export function verifyDemoCredentials(username: string, password: string): boolean {
  const credentials = getDemoCredentials();
  if (!credentials) return false;
  const usernameMatches = safeEqual(username.trim().toLowerCase(), credentials.username);
  const passwordMatches = safeEqual(password, credentials.password);
  return usernameMatches && passwordMatches;
}

export function setDemoSessionCookie(req: Request, res: Response): void {
  const expiresAt = Date.now() + DEMO_SESSION_TTL_MS;
  const payload = `demo:${expiresAt}`;
  const signature = signPayload(payload);
  const isSecure =
    req.secure || req.headers["x-forwarded-proto"] === "https";

  res.cookie(DEMO_COOKIE_NAME, `${payload}.${signature}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure,
    path: "/",
    maxAge: DEMO_SESSION_TTL_MS,
  });
}

export function clearDemoSessionCookie(req: Request, res: Response): void {
  const isSecure =
    req.secure || req.headers["x-forwarded-proto"] === "https";
  res.clearCookie(DEMO_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure,
    path: "/",
  });
}

export function hasValidDemoSession(req: Request): boolean {
  const token = req.cookies?.[DEMO_COOKIE_NAME];
  if (typeof token !== "string") return false;
  const dotIndex = token.lastIndexOf(".");
  if (dotIndex <= 0) return false;

  const payload = token.slice(0, dotIndex);
  const signature = token.slice(dotIndex + 1);
  if (!payload.startsWith("demo:")) return false;

  const expiresAt = Number(payload.slice("demo:".length));
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false;

  try {
    const expected = signPayload(payload);
    return safeEqual(signature, expected);
  } catch {
    return false;
  }
}
