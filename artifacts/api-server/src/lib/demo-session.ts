import crypto from "node:crypto";
import type { Request, Response } from "express";

export const DEMO_RECEPTION_USERNAME = "recepcion.demo";
const DEMO_RECEPTION_PASSWORD = "AltheaDemo2026!";
const DEMO_COOKIE_NAME = "althea_demo_reception";
const DEMO_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function getSigningKey(): string {
  const secret = process.env.SESSION_SECRET || process.env.CLERK_SECRET_KEY;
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

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getSigningKey())
    .update(payload)
    .digest("base64url");
}

export function verifyDemoCredentials(username: string, password: string): boolean {
  const normalizedUsername = username.trim().toLowerCase();
  const usernameMatches = safeEqual(normalizedUsername, DEMO_RECEPTION_USERNAME);
  const passwordMatches = safeEqual(password, DEMO_RECEPTION_PASSWORD);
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
