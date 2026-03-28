import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const mentorsTable = pgTable("mentors", {
  id: serial("id").primaryKey(),
  mentorId: text("mentor_id").notNull().unique(),
  name: text("name").notNull(),
  department: text("department").notNull(),
  designation: text("designation").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  username: text("username").notNull().unique(),
  status: text("status").notNull().default("active").$type<"active" | "inactive">(),
  userId: integer("user_id").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMentorSchema = createInsertSchema(mentorsTable).omit({ id: true, createdAt: true });
export type InsertMentor = z.infer<typeof insertMentorSchema>;
export type Mentor = typeof mentorsTable.$inferSelect;
