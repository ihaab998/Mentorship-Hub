import { pgTable, serial, integer, text, timestamp, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { mentorsTable } from "./mentors";
import { menteesTable } from "./mentees";

export const allocationsTable = pgTable("allocations", {
  id: serial("id").primaryKey(),
  mentorId: integer("mentor_id").notNull().references(() => mentorsTable.id, { onDelete: "cascade" }),
  menteeId: integer("mentee_id").notNull().references(() => menteesTable.id, { onDelete: "cascade" }),
  academicYear: text("academic_year").notNull(),
  allocatedDate: timestamp("allocated_date").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  unique("unique_mentee_allocation").on(table.menteeId, table.academicYear),
]);

export const insertAllocationSchema = createInsertSchema(allocationsTable).omit({ id: true, createdAt: true });
export type InsertAllocation = z.infer<typeof insertAllocationSchema>;
export type Allocation = typeof allocationsTable.$inferSelect;
