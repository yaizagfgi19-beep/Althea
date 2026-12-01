import { getAuth, clerkClient } from "@clerk/express";
import type { Request, RequestHandler } from "express";

export async function hasReceptionAccess(req: Request): Promise<boolean> {
  const { userId } = getAuth(req);
  if (!userId) return false;
  const allowedEmail = process.env.ALTHEA_RECEPTION_EMAIL?.trim().toLowerCase();
  if (!allowedEmail) return false;
  const user = await clerkClient.users.getUser(userId);
  return user.emailAddresses.some(
    (email) => email.verification?.status === "verified" &&
      email.emailAddress.toLowerCase() === allowedEmail,
  );
}

export const requireReception: RequestHandler = async (req, res, next) => {
  if (!getAuth(req).userId) {
    res.status(401).json({ error: "Inicia sesión para acceder a recepción." });
    return;
  }
  if (!(await hasReceptionAccess(req))) {
    res.status(403).json({ error: "Esta cuenta no tiene acceso a recepción." });
    return;
  }
  res.setHeader("Cache-Control", "no-store");
  next();
};
