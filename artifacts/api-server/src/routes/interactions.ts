import { Router } from "express";
import { db } from "@workspace/db";
import { interactionsTable, mentorsTable, menteesTable, allocationsTable } from "@workspace/db/schema";
import { eq, and, gte, lte, between } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

async function getInteractionWithDetails(id: number) {
  const [inter] = await db.select().from(interactionsTable).where(eq(interactionsTable.id, id)).limit(1);
  if (!inter) return null;

  const [mentor] = await db.select().from(mentorsTable).where(eq(mentorsTable.id, inter.mentorId)).limit(1);
  const [mentee] = await db.select().from(menteesTable).where(eq(menteesTable.id, inter.menteeId)).limit(1);

  return { ...inter, mentor, mentee };
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const { mentorId, menteeId, academicYear, department, dateFrom, dateTo } = req.query as Record<string, string>;
    const session = req.session;

    let interactions = await db.select().from(interactionsTable);

    const enriched = await Promise.all(
      interactions.map(async (inter) => {
        const [mentor] = await db.select().from(mentorsTable).where(eq(mentorsTable.id, inter.mentorId)).limit(1);
        const [mentee] = await db.select().from(menteesTable).where(eq(menteesTable.id, inter.menteeId)).limit(1);
        return { ...inter, mentor, mentee };
      })
    );

    let results = enriched.filter(i => i.mentor && i.mentee);

    if (session.role === "mentor" && session.mentorId) {
      results = results.filter(i => i.mentorId === session.mentorId);
    }
    if (mentorId) results = results.filter(i => i.mentorId === parseInt(mentorId));
    if (menteeId) results = results.filter(i => i.menteeId === parseInt(menteeId));
    if (department) results = results.filter(i => i.mentor?.department === department);
    if (dateFrom) results = results.filter(i => i.date >= dateFrom);
    if (dateTo) results = results.filter(i => i.date <= dateTo);

    res.json(results);
  } catch (err) {
    req.log.error({ err }, "Get interactions error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const { mentorId, menteeId, date, mode, issueDiscussed, actionTaken, remarks, nextFollowupDate } = req.body;
    const session = req.session;

    if (!mentorId || !menteeId || !date || !mode || !issueDiscussed || !actionTaken) {
      res.status(400).json({ error: "Bad Request", message: "Required fields: mentorId, menteeId, date, mode, issueDiscussed, actionTaken" });
      return;
    }

    if (session.role === "mentor" && session.mentorId !== mentorId) {
      res.status(403).json({ error: "Forbidden", message: "You can only add interactions for your own mentees" });
      return;
    }

    const allocation = await db
      .select()
      .from(allocationsTable)
      .where(and(eq(allocationsTable.mentorId, mentorId), eq(allocationsTable.menteeId, menteeId)))
      .limit(1);

    if (allocation.length === 0) {
      res.status(403).json({ error: "Forbidden", message: "This mentor is not assigned to this mentee" });
      return;
    }

    const [inter] = await db.insert(interactionsTable).values({
      mentorId,
      menteeId,
      date,
      mode,
      issueDiscussed,
      actionTaken,
      remarks: remarks || null,
      nextFollowupDate: nextFollowupDate || null,
    }).returning();

    const result = await getInteractionWithDetails(inter.id);
    res.status(201).json(result);
  } catch (err) {
    req.log.error({ err }, "Create interaction error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.put("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [existing] = await db.select().from(interactionsTable).where(eq(interactionsTable.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: "Not Found", message: "Interaction not found" });
      return;
    }

    const session = req.session;
    if (session.role === "mentor" && existing.mentorId !== session.mentorId) {
      res.status(403).json({ error: "Forbidden", message: "You can only edit your own interactions" });
      return;
    }

    const { date, mode, issueDiscussed, actionTaken, remarks, nextFollowupDate } = req.body;
    const updateData: Partial<typeof interactionsTable.$inferInsert> = {};
    if (date !== undefined) updateData.date = date;
    if (mode !== undefined) updateData.mode = mode;
    if (issueDiscussed !== undefined) updateData.issueDiscussed = issueDiscussed;
    if (actionTaken !== undefined) updateData.actionTaken = actionTaken;
    if (remarks !== undefined) updateData.remarks = remarks;
    if (nextFollowupDate !== undefined) updateData.nextFollowupDate = nextFollowupDate;

    await db.update(interactionsTable).set(updateData).where(eq(interactionsTable.id, id));
    const result = await getInteractionWithDetails(id);
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Update interaction error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [existing] = await db.select().from(interactionsTable).where(eq(interactionsTable.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: "Not Found", message: "Interaction not found" });
      return;
    }
    await db.delete(interactionsTable).where(eq(interactionsTable.id, id));
    res.json({ success: true, message: "Interaction deleted" });
  } catch (err) {
    req.log.error({ err }, "Delete interaction error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
