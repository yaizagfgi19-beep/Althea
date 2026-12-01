import { pgTable, serial, text, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const requestStatus = pgEnum("althea_request_status", ["Pendiente", "Contactado", "Confirmado"]);
export const appointmentRequests = pgTable("althea_requests", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  contact: text("contact").notNull(),
  appointmentTypeId: text("appointment_type_id").notNull(),
  consent: boolean("consent").notNull(),
  status: requestStatus("status").notNull().default("Pendiente"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
export const insertAppointmentRequestSchema = createInsertSchema(appointmentRequests).omit({
  id: true, status: true, createdAt: true, updatedAt: true,
});
export type InsertAppointmentRequest = z.infer<typeof insertAppointmentRequestSchema>;
