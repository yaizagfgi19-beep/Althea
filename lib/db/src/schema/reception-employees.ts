import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const receptionEmployees = pgTable("althea_employees", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  firstAccessAt: timestamp("first_access_at", { withTimezone: true }),
});
