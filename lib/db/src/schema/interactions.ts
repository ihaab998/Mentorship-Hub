import { pgTable, serial, integer, text, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { mentorsTable } from "./mentors";
import { menteesTable } from "./mentees";

export const interactionsTable = pgTable("interactions", {
  id: serial("id").primaryKey(),
  mentorId: integer("mentor_id").notNull().references(() => mentorsTable.id, { onDelete: "cascade" }),
  menteeId: integer("mentee_id").notNull().references(() => menteesTable.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  mode: text("mode").notNull(),
  issueDiscussed: text("issue_discussed").notNull(),
  actionTaken: text("action_taken").notNull(),
  remarks: text("remarks"),
  nextFollowupDate: date("next_followup_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertInteractionSchema = createInsertSchema(interactionsTable).omit({ id: true, createdAt: true });
export type InsertInteraction = z.infer<typeof insertInteractionSchema>;
export type Interaction = typeof interactionsTable.$inferSelect;
