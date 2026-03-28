import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const menteesTable = pgTable("mentees", {
  id: serial("id").primaryKey(),
  menteeId: text("mentee_id").notNull().unique(),
  name: text("name").notNull(),
  department: text("department").notNull(),
  semester: text("semester").notNull(),
  rollNumber: text("roll_number").notNull().unique(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  status: text("status").notNull().default("active").$type<"active" | "inactive">(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMenteeSchema = createInsertSchema(menteesTable).omit({ id: true, createdAt: true });
export type InsertMentee = z.infer<typeof insertMenteeSchema>;
export type Mentee = typeof menteesTable.$inferSelect;
