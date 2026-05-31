import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const supportQueriesTable = pgTable("support_queries", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status").notNull().default("pending"),
  adminReply: text("admin_reply"),
  repliedAt: timestamp("replied_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSupportQuerySchema = createInsertSchema(supportQueriesTable).omit({ id: true, createdAt: true, adminReply: true, repliedAt: true, status: true });
export type InsertSupportQuery = z.infer<typeof insertSupportQuerySchema>;
export type SupportQuery = typeof supportQueriesTable.$inferSelect;
