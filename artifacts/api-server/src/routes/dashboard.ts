import { Router } from "express";
import { db } from "@workspace/db";
import { mentorsTable, menteesTable, allocationsTable, interactionsTable } from "@workspace/db/schema";
import { eq, and, desc, gte } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/admin", requireAuth, async (req, res) => {
  try {
    if (req.session.role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const [mentors, mentees, allocations, interactions] = await Promise.all([
      db.select().from(mentorsTable),
      db.select().from(menteesTable),
      db.select().from(allocationsTable),
      db.select().from(interactionsTable).orderBy(desc(interactionsTable.createdAt)).limit(10),
    ]);

    const recentEnriched = await Promise.all(
      interactions.map(async (inter) => {
        const [mentor] = await db.select().from(mentorsTable).where(eq(mentorsTable.id, inter.mentorId)).limit(1);
        const [mentee] = await db.select().from(menteesTable).where(eq(menteesTable.id, inter.menteeId)).limit(1);
        return { ...inter, mentor, mentee };
      })
    );

    const departments = [...new Set(mentors.map(m => m.department))];
    const departmentStats = departments.map(dept => ({
      department: dept,
      mentorCount: mentors.filter(m => m.department === dept).length,
      menteeCount: mentees.filter(m => m.department === dept).length,
      interactionCount: 0,
    }));

    res.json({
      totalMentors: mentors.length,
      totalMentees: mentees.length,
      totalAllocations: allocations.length,
      totalInteractions: (await db.select().from(interactionsTable)).length,
      recentInteractions: recentEnriched,
      departmentStats,
    });
  } catch (err) {
    req.log.error({ err }, "Admin dashboard error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.get("/mentor", requireAuth, async (req, res) => {
  try {
    const session = req.session;
    if (session.role !== "mentor" || !session.mentorId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const mentorId = session.mentorId;

    const [mentor] = await db.select().from(mentorsTable).where(eq(mentorsTable.id, mentorId)).limit(1);
    if (!mentor) {
      res.status(404).json({ error: "Mentor not found" });
      return;
    }

    const myAllocations = await db.select().from(allocationsTable).where(eq(allocationsTable.mentorId, mentorId));
    const menteeIds = myAllocations.map(a => a.menteeId);

    const assignedMentees = menteeIds.length > 0
      ? await Promise.all(menteeIds.map(async id => {
          const [m] = await db.select().from(menteesTable).where(eq(menteesTable.id, id)).limit(1);
          return m;
        }))
      : [];

    const allInteractions = await db
      .select()
      .from(interactionsTable)
      .where(eq(interactionsTable.mentorId, mentorId))
      .orderBy(desc(interactionsTable.createdAt));

    const enriched = await Promise.all(
      allInteractions.map(async (inter) => {
        const [m] = await db.select().from(menteesTable).where(eq(menteesTable.id, inter.menteeId)).limit(1);
        return { ...inter, mentor, mentee: m };
      })
    );

    const today = new Date().toISOString().split("T")[0];
    const pendingFollowups = enriched.filter(i => i.nextFollowupDate && i.nextFollowupDate >= today);
    const recentInteractions = enriched.slice(0, 5);

    res.json({
      mentor,
      assignedMentees: assignedMentees.filter(Boolean),
      recentInteractions,
      pendingFollowups,
      totalInteractions: allInteractions.length,
    });
  } catch (err) {
    req.log.error({ err }, "Mentor dashboard error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
