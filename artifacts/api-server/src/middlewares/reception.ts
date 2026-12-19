import { getAuth, clerkClient } from "@clerk/express";
import type { Request, RequestHandler } from "express";
import { hasValidDemoSession } from "../lib/demo-session";

export interface ReceptionSession {
  allowed: boolean;
  isDemo: boolean;
}

export async function getReceptionSession(
  req: Request,
): Promise<ReceptionSession> {
  const { userId } = getAuth(req);
  if (userId) {
    const allowedEmail = process.env.ALTHEA_RECEPTION_EMAIL?.trim().toLowerCase();
    if (allowedEmail) {
      const user = await clerkClient.users.getUser(userId);
      const isPersonalAllowed = user.emailAddresses.some(
        (email) =>
          email.verification?.status === "verified" &&
          email.emailAddress.toLowerCase() === allowedEmail,
      );
      if (isPersonalAllowed) {
        return { allowed: true, isDemo: false };
      }
    }
  }

  if (hasValidDemoSession(req)) {
    return { allowed: true, isDemo: true };
  }

  return { allowed: false, isDemo: false };
}

export async function hasReceptionAccess(req: Request): Promise<boolean> {
  return (await getReceptionSession(req)).allowed;
}

export const requireReception: RequestHandler = async (req, res, next) => {
  const session = await getReceptionSession(req);
  if (session.allowed) {
    res.setHeader("Cache-Control", "no-store");
    next();
    return;
  }

  if (!getAuth(req).userId) {
    res.status(401).json({ error: "Inicia sesión para acceder a recepción." });
    return;
  }

  res.status(403).json({ error: "Esta cuenta no tiene acceso a recepción." });
};
