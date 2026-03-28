import { Router } from "express";
import { db } from "@workspace/db";
import { allocationsTable, mentorsTable, menteesTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAdmin, requireAuth } from "../lib/auth";

const router = Router();

async function getAllocationWithDetails(id: number) {
  const [alloc] = await db
    .select()
    .from(allocationsTable)
    .where(eq(allocationsTable.id, id))
    .limit(1);

  if (!alloc) return null;

  const [mentor] = await db.select().from(mentorsTable).where(eq(mentorsTable.id, alloc.mentorId)).limit(1);
  const [mentee] = await db.select().from(menteesTable).where(eq(menteesTable.id, alloc.menteeId)).limit(1);

  return { ...alloc, mentor, mentee };
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const { mentorId, academicYear, department } = req.query as Record<string, string>;

    const session = req.session;
    let allocs = await db.select().from(allocationsTable);

    const filtered = await Promise.all(
      allocs.map(async (alloc) => {
        const [mentor] = await db.select().from(mentorsTable).where(eq(mentorsTable.id, alloc.mentorId)).limit(1);
        const [mentee] = await db.select().from(menteesTable).where(eq(menteesTable.id, alloc.menteeId)).limit(1);
        return { ...alloc, mentor, mentee };
      })
    );

    let results = filtered.filter(a => a.mentor && a.mentee);

    if (mentorId) results = results.filter(a => a.mentorId === parseInt(mentorId));
    if (academicYear) results = results.filter(a => a.academicYear === academicYear);
    if (department) results = results.filter(a => a.mentor?.department === department);
    if (session.role === "mentor" && session.mentorId) {
      results = results.filter(a => a.mentorId === session.mentorId);
    }

    res.json(results);
  } catch (err) {
    req.log.error({ err }, "Get allocations error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.post("/", requireAdmin, async (req, res) => {
  try {
    const { mentorId, menteeId, academicYear, allocatedDate } = req.body;

    if (!mentorId || !menteeId || !academicYear) {
      res.status(400).json({ error: "Bad Request", message: "mentorId, menteeId, and academicYear are required" });
      return;
    }

    const [existing] = await db
      .select()
      .from(allocationsTable)
      .where(and(eq(allocationsTable.menteeId, menteeId), eq(allocationsTable.academicYear, academicYear)))
      .limit(1);

    if (existing) {
      res.status(400).json({ error: "Bad Request", message: "Mentee is already allocated for this academic year" });
      return;
    }

    const [alloc] = await db.insert(allocationsTable).values({
      mentorId,
      menteeId,
      academicYear,
      allocatedDate: allocatedDate ? new Date(allocatedDate) : new Date(),
    }).returning();

    const result = await getAllocationWithDetails(alloc.id);
    res.status(201).json(result);
  } catch (err: any) {
    req.log.error({ err }, "Create allocation error");
    if (err.code === "23505") {
      res.status(400).json({ error: "Bad Request", message: "Mentee is already allocated for this academic year" });
      return;
    }
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.put("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { mentorId, academicYear } = req.body;

    const [existing] = await db.select().from(allocationsTable).where(eq(allocationsTable.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: "Not Found", message: "Allocation not found" });
      return;
    }

    const updateData: Partial<typeof allocationsTable.$inferInsert> = {};
    if (mentorId !== undefined) updateData.mentorId = mentorId;
    if (academicYear !== undefined) updateData.academicYear = academicYear;

    await db.update(allocationsTable).set(updateData).where(eq(allocationsTable.id, id));
    const result = await getAllocationWithDetails(id);
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Update allocation error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [existing] = await db.select().from(allocationsTable).where(eq(allocationsTable.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: "Not Found", message: "Allocation not found" });
      return;
    }
    await db.delete(allocationsTable).where(eq(allocationsTable.id, id));
    res.json({ success: true, message: "Allocation removed" });
  } catch (err) {
    req.log.error({ err }, "Delete allocation error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
