import { getAuth, clerkClient } from "@clerk/express";
import type { Request, RequestHandler } from "express";
import { and, inArray, isNull } from "drizzle-orm";
import { db, receptionEmployees } from "@workspace/db";
import { hasValidDemoSession } from "../lib/demo-session";

export interface ReceptionSession {
  allowed: boolean;
  isDemo: boolean;
  isAdmin: boolean;
}

export async function getReceptionSession(
  req: Request,
): Promise<ReceptionSession> {
  const { userId } = getAuth(req);
  if (userId) {
    const user = await clerkClient.users.getUser(userId);
    const emails = user.emailAddresses
      .filter((email) => email.verification?.status === "verified")
      .map((email) => email.emailAddress.toLowerCase());
    const adminEmail = process.env.ALTHEA_RECEPTION_EMAIL?.trim().toLowerCase();
    if (adminEmail && emails.includes(adminEmail)) {
      return { allowed: true, isDemo: false, isAdmin: true };
    }
    if (emails.length > 0) {
      const employees = await db
        .select({ id: receptionEmployees.id })
        .from(receptionEmployees)
        .where(inArray(receptionEmployees.email, emails));
      if (employees.length > 0) {
        await db
          .update(receptionEmployees)
          .set({ firstAccessAt: new Date() })
          .where(and(
            inArray(receptionEmployees.email, emails),
            isNull(receptionEmployees.firstAccessAt),
          ));
        return { allowed: true, isDemo: false, isAdmin: false };
      }
    }
  }

  if (hasValidDemoSession(req)) {
    return { allowed: true, isDemo: true, isAdmin: false };
  }

  return { allowed: false, isDemo: false, isAdmin: false };
}

function guard(isPermitted: (session: ReceptionSession) => boolean): RequestHandler {
  return async (req, res, next) => {
    const session = await getReceptionSession(req);
    if (isPermitted(session)) {
      res.setHeader("Cache-Control", "no-store");
      next();
      return;
    }

    if (!getAuth(req).userId && !session.allowed) {
      res.status(401).json({ error: "Inicia sesión para acceder a recepción." });
      return;
    }

    res.status(403).json({ error: "Esta cuenta no tiene permiso para esta acción." });
  };
}

export const requireReception = guard((session) => session.allowed);
export const requireAdmin = guard((session) => session.isAdmin);
