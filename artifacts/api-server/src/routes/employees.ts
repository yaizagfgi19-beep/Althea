import { Router, type IRouter } from "express";
import { clerkClient } from "@clerk/express";
import { asc, eq } from "drizzle-orm";
import { db, receptionEmployees } from "@workspace/db";
import {
  AddEmployeeBody, AddEmployeeResponse, ListEmployeesResponse,
} from "@workspace/api-zod";
import { requireAdmin } from "../middlewares/reception";
import { getClerkProxyHost } from "../middlewares/clerkProxyMiddleware";

const router: IRouter = Router();
const serialize = (row: typeof receptionEmployees.$inferSelect) => ({
  id: row.id,
  email: row.email,
  active: row.firstAccessAt !== null,
  createdAt: row.createdAt.toISOString(),
});

router.use("/reception/employees", requireAdmin);

router.get("/reception/employees", async (_req, res): Promise<void> => {
  const rows = await db.select().from(receptionEmployees).orderBy(asc(receptionEmployees.email));
  res.json(ListEmployeesResponse.parse(rows.map(serialize)));
});

router.post("/reception/employees", async (req, res): Promise<void> => {
  const parsed = AddEmployeeBody.safeParse(req.body);
  const email = parsed.success ? parsed.data.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Indica un correo válido." });
    return;
  }
  if (email === process.env.ALTHEA_RECEPTION_EMAIL?.trim().toLowerCase()) {
    res.status(400).json({ error: "Esa cuenta ya es la administradora." });
    return;
  }
  const [row] = await db.insert(receptionEmployees).values({ email }).onConflictDoNothing().returning();
  if (!row) {
    res.status(409).json({ error: "Ese correo ya está autorizado." });
    return;
  }

  // La autorización no depende del correo de invitación: si falla, la persona puede registrarse.
  let invitationSent = false;
  try {
    await clerkClient.invitations.createInvitation({
      emailAddress: email,
      redirectUrl: `https://${getClerkProxyHost(req)}/sign-up`,
      ignoreExisting: true,
    });
    invitationSent = true;
  } catch (error) {
    req.log.warn({ errorName: (error as Error).name }, "Invitation not sent");
  }
  res.status(201).json(AddEmployeeResponse.parse({ employee: serialize(row), invitationSent }));
});

router.delete("/reception/employees/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(400).json({ error: "Empleado no válido." });
    return;
  }
  const [row] = await db.delete(receptionEmployees).where(eq(receptionEmployees.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "No se ha encontrado esa autorización." });
    return;
  }
  res.status(204).end();
});

export default router;
