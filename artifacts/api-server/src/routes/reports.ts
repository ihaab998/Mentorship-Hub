import { Router } from "express";
import { db } from "@workspace/db";
import { mentorsTable, menteesTable, allocationsTable, interactionsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/consolidated", requireAuth, async (req, res) => {
  try {
    const { department, mentorId, semester, academicYear } = req.query as Record<string, string>;

    let mentors = await db.select().from(mentorsTable);
    if (department) mentors = mentors.filter(m => m.department === department);
    if (mentorId) mentors = mentors.filter(m => m.id === parseInt(mentorId));

    const report = await Promise.all(
      mentors.map(async (mentor) => {
        let allocQuery = await db.select().from(allocationsTable).where(eq(allocationsTable.mentorId, mentor.id));
        if (academicYear) allocQuery = allocQuery.filter(a => a.academicYear === academicYear);

        const mentees = await Promise.all(
          allocQuery.map(async (alloc) => {
            const [mentee] = await db.select().from(menteesTable).where(eq(menteesTable.id, alloc.menteeId)).limit(1);
            return mentee;
          })
        );

        let filteredMentees = mentees.filter(Boolean);
        if (semester) filteredMentees = filteredMentees.filter(m => m!.semester === semester);

        const year = academicYear || (allocQuery[0]?.academicYear ?? "");

        return {
          mentor,
          mentees: filteredMentees,
          academicYear: year,
          totalMentees: filteredMentees.length,
        };
      })
    );

    res.json(report);
  } catch (err) {
    req.log.error({ err }, "Consolidated report error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.get("/individual", requireAuth, async (req, res) => {
  try {
    const { mentorId, menteeId, dateFrom, dateTo } = req.query as Record<string, string>;

    if (!mentorId || !menteeId) {
      res.status(400).json({ error: "Bad Request", message: "mentorId and menteeId are required" });
      return;
    }

    const [mentor] = await db.select().from(mentorsTable).where(eq(mentorsTable.id, parseInt(mentorId))).limit(1);
    const [mentee] = await db.select().from(menteesTable).where(eq(menteesTable.id, parseInt(menteeId))).limit(1);

    if (!mentor || !mentee) {
      res.status(404).json({ error: "Not Found", message: "Mentor or mentee not found" });
      return;
    }

    let interactions = await db
      .select()
      .from(interactionsTable)
      .where(eq(interactionsTable.mentorId, parseInt(mentorId)));

    interactions = interactions.filter(i => i.menteeId === parseInt(menteeId));
    if (dateFrom) interactions = interactions.filter(i => i.date >= dateFrom);
    if (dateTo) interactions = interactions.filter(i => i.date <= dateTo);

    const enriched = interactions.map(i => ({ ...i, mentor, mentee }));

    res.json({
      mentor,
      mentee,
      interactions: enriched,
      totalInteractions: enriched.length,
    });
  } catch (err) {
    req.log.error({ err }, "Individual report error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.get("/yearwise", requireAuth, async (req, res) => {
  try {
    const { academicYear, department } = req.query as Record<string, string>;

    if (!academicYear) {
      res.status(400).json({ error: "Bad Request", message: "academicYear is required" });
      return;
    }

    const allAllocations = await db.select().from(allocationsTable).where(eq(allocationsTable.academicYear, academicYear));
    const mentorIds = [...new Set(allAllocations.map(a => a.mentorId))];

    let allInteractions = await db.select().from(interactionsTable);

    const enriched = await Promise.all(
      allInteractions.map(async (inter) => {
        const [mentor] = await db.select().from(mentorsTable).where(eq(mentorsTable.id, inter.mentorId)).limit(1);
        const [mentee] = await db.select().from(menteesTable).where(eq(menteesTable.id, inter.menteeId)).limit(1);
        return { ...inter, mentor, mentee };
      })
    );

    let filtered = enriched.filter(i => i.mentor && i.mentee);
    if (department) filtered = filtered.filter(i => i.mentor?.department === department);

    const mentors = await db.select().from(mentorsTable);
    const mentorSummary = await Promise.all(
      mentorIds.map(async (mId) => {
        const [mentor] = await db.select().from(mentorsTable).where(eq(mentorsTable.id, mId)).limit(1);
        if (!mentor) return null;
        if (department && mentor.department !== department) return null;

        const mAllocs = allAllocations.filter(a => a.mentorId === mId);
        const mInteractions = filtered.filter(i => i.mentorId === mId);

        return {
          mentor,
          interactionCount: mInteractions.length,
          menteeCount: mAllocs.length,
        };
      })
    );

    res.json({
      academicYear,
      department: department || null,
      totalInteractions: filtered.length,
      interactions: filtered,
      summary: mentorSummary.filter(Boolean),
    });
  } catch (err) {
    req.log.error({ err }, "Yearwise report error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.get("/mentorwise", requireAuth, async (req, res) => {
  try {
    const { mentorId, academicYear, department } = req.query as Record<string, string>;

    if (!mentorId) {
      res.status(400).json({ error: "Bad Request", message: "mentorId is required" });
      return;
    }

    const [mentor] = await db.select().from(mentorsTable).where(eq(mentorsTable.id, parseInt(mentorId))).limit(1);
    if (!mentor) {
      res.status(404).json({ error: "Not Found", message: "Mentor not found" });
      return;
    }

    let allocations = await db.select().from(allocationsTable).where(eq(allocationsTable.mentorId, mentor.id));
    if (academicYear) allocations = allocations.filter(a => a.academicYear === academicYear);

    const menteeIds = [...new Set(allocations.map(a => a.menteeId))];

    let allInteractions = await db
      .select()
      .from(interactionsTable)
      .where(eq(interactionsTable.mentorId, mentor.id));

    const menteeReports = await Promise.all(
      menteeIds.map(async (mId) => {
        const [mentee] = await db.select().from(menteesTable).where(eq(menteesTable.id, mId)).limit(1);
        if (!mentee) return null;
        if (department && mentee.department !== department) return null;

        const mInteractions = allInteractions.filter(i => i.menteeId === mId).map(i => ({
          ...i,
          mentor,
          mentee,
        }));

        return {
          mentee,
          interactions: mInteractions,
          totalInteractions: mInteractions.length,
        };
      })
    );

    const validReports = menteeReports.filter(Boolean);

    res.json({
      mentor,
      academicYear: academicYear || null,
      totalInteractions: validReports.reduce((sum, r) => sum + (r?.totalInteractions ?? 0), 0),
      menteeReports: validReports,
    });
  } catch (err) {
    req.log.error({ err }, "Mentorwise report error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
