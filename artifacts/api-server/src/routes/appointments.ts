import { Router, type IRouter } from "express";
import { rateLimit } from "express-rate-limit";
import { desc, eq, sql } from "drizzle-orm";
import { db, appointmentRequests } from "@workspace/db";
import {
  CreateRequestBody, CreateRequestResponse, DemoLoginBody, DemoLoginResponse,
  DemoLogoutResponse, GetReceptionAccessResponse, ListAppointmentTypesResponse,
  ListRequestsResponse, UpdateRequestStatusBody, UpdateRequestStatusParams,
  UpdateRequestStatusResponse, GetReceptionSummaryResponse,
} from "@workspace/api-zod";
import { appointmentTypes } from "../lib/appointment-types";
import {
  clearDemoSessionCookie,
  setDemoSessionCookie,
  verifyDemoCredentials,
} from "../lib/demo-session";
import { getReceptionSession, requireReception } from "../middlewares/reception";

const router: IRouter = Router();
const publicRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-8", legacyHeaders: false,
  message: { error: "Has enviado varias solicitudes. Espera unos minutos antes de intentarlo otra vez." },
});
const demoLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false,
  message: { error: "Demasiados intentos. Espera unos minutos antes de intentarlo de nuevo." },
});
const serialize = (row: typeof appointmentRequests.$inferSelect) => ({
  id: row.id, name: row.name, contact: row.contact,
  appointmentTypeId: row.appointmentTypeId, status: row.status,
  createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
});

router.get("/appointment-types", (_req, res) => {
  res.json(ListAppointmentTypesResponse.parse(appointmentTypes));
});

router.post("/requests", publicRequestLimiter, async (req, res): Promise<void> => {
  const parsed = CreateRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Revisa el nombre, el contacto y el tipo de cita." });
    return;
  }
  const data = { ...parsed.data, name: parsed.data.name.trim(), contact: parsed.data.contact.trim() };
  const validContact = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contact) ||
    (/^\+?[\d\s().-]+$/.test(data.contact) && data.contact.replace(/\D/g, "").length >= 9 && data.contact.replace(/\D/g, "").length <= 15);
  if (data.name.length < 2 || !validContact || data.consent !== true ||
    !appointmentTypes.some((type) => type.id === data.appointmentTypeId)) {
    res.status(400).json({ error: "Indica un contacto válido, selecciona una cita y acepta el uso de tus datos." });
    return;
  }
  const [row] = await db.insert(appointmentRequests).values(data).returning();
  res.status(201).json(CreateRequestResponse.parse({ id: row!.id, status: row!.status }));
});

router.get("/reception/access", async (req, res): Promise<void> => {
  res.setHeader("Cache-Control", "no-store");
  res.json(GetReceptionAccessResponse.parse(await getReceptionSession(req)));
});

router.post("/reception/demo-login", demoLoginLimiter, (req, res): void => {
  res.setHeader("Cache-Control", "no-store");
  const parsed = DemoLoginBody.safeParse(req.body);
  if (!parsed.success || !verifyDemoCredentials(parsed.data.username, parsed.data.password)) {
    res.status(401).json({ error: "Usuario o contraseña de demostración incorrectos." });
    return;
  }
  setDemoSessionCookie(req, res);
  res.json(DemoLoginResponse.parse({ allowed: true, isDemo: true, isAdmin: false }));
});

router.post("/reception/demo-logout", (req, res): void => {
  res.setHeader("Cache-Control", "no-store");
  clearDemoSessionCookie(req, res);
  res.json(DemoLogoutResponse.parse({ allowed: false, isDemo: false, isAdmin: false }));
});
router.use("/reception/requests", requireReception);
router.use("/reception/summary", requireReception);

router.get("/reception/requests", async (_req, res): Promise<void> => {
  const rows = await db.select().from(appointmentRequests).orderBy(desc(appointmentRequests.createdAt));
  res.json(ListRequestsResponse.parse(rows.map(serialize)));
});

router.patch("/reception/requests/:id", async (req, res): Promise<void> => {
  const params = UpdateRequestStatusParams.safeParse(req.params);
  const body = UpdateRequestStatusBody.safeParse(req.body);
  if (!params.success || !body.success || !Number.isSafeInteger(params.data.id) || params.data.id <= 0) {
    res.status(400).json({ error: "Solicitud o estado no válido." });
    return;
  }
  const [row] = await db.update(appointmentRequests).set({
    status: body.data.status, updatedAt: new Date(),
  }).where(eq(appointmentRequests.id, params.data.id)).returning();
  if (!row) {
    res.status(404).json({ error: "No se ha encontrado la solicitud." });
    return;
  }
  res.json(UpdateRequestStatusResponse.parse(serialize(row)));
});

router.get("/reception/summary", async (_req, res): Promise<void> => {
  const [summary] = await db.select({
    total: sql<number>`count(*)::int`,
    pending: sql<number>`count(*) filter (where status = 'Pendiente')::int`,
    contacted: sql<number>`count(*) filter (where status = 'Contactado')::int`,
    confirmed: sql<number>`count(*) filter (where status = 'Confirmado')::int`,
  }).from(appointmentRequests);
  res.json(GetReceptionSummaryResponse.parse(summary));
});
export default router;
