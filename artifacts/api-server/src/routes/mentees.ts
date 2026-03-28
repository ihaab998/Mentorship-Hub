import { Router } from "express";
import { db } from "@workspace/db";
import { menteesTable } from "@workspace/db/schema";
import { eq, and, ilike, or } from "drizzle-orm";
import { requireAdmin, requireAuth } from "../lib/auth";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const { department, semester, status, search } = req.query as Record<string, string>;
    let query = db.select().from(menteesTable).$dynamic();

    const conditions = [];
    if (department) conditions.push(eq(menteesTable.department, department));
    if (semester) conditions.push(eq(menteesTable.semester, semester));
    if (status) conditions.push(eq(menteesTable.status, status as "active" | "inactive"));
    if (search) {
      conditions.push(
        or(
          ilike(menteesTable.name, `%${search}%`),
          ilike(menteesTable.email, `%${search}%`),
          ilike(menteesTable.rollNumber, `%${search}%`),
          ilike(menteesTable.menteeId, `%${search}%`),
        )!
      );
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const mentees = await query;
    res.json(mentees);
  } catch (err) {
    req.log.error({ err }, "Get mentees error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.post("/", requireAdmin, async (req, res) => {
  try {
    const { menteeId, name, department, semester, rollNumber, email, phone, status } = req.body;

    if (!menteeId || !name || !department || !semester || !rollNumber || !email || !phone) {
      res.status(400).json({ error: "Bad Request", message: "All required fields must be provided" });
      return;
    }

    const [mentee] = await db.insert(menteesTable).values({
      menteeId,
      name,
      department,
      semester,
      rollNumber,
      email,
      phone,
      status: status || "active",
    }).returning();

    res.status(201).json(mentee);
  } catch (err: any) {
    req.log.error({ err }, "Create mentee error");
    if (err.code === "23505") {
      res.status(400).json({ error: "Bad Request", message: "Mentee ID, roll number, or email already exists" });
      return;
    }
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [mentee] = await db.select().from(menteesTable).where(eq(menteesTable.id, id)).limit(1);
    if (!mentee) {
      res.status(404).json({ error: "Not Found", message: "Mentee not found" });
      return;
    }
    res.json(mentee);
  } catch (err) {
    req.log.error({ err }, "Get mentee error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.put("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [existing] = await db.select().from(menteesTable).where(eq(menteesTable.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: "Not Found", message: "Mentee not found" });
      return;
    }

    const updateData: Partial<typeof menteesTable.$inferInsert> = {};
    const { menteeId, name, department, semester, rollNumber, email, phone, status } = req.body;
    if (menteeId !== undefined) updateData.menteeId = menteeId;
    if (name !== undefined) updateData.name = name;
    if (department !== undefined) updateData.department = department;
    if (semester !== undefined) updateData.semester = semester;
    if (rollNumber !== undefined) updateData.rollNumber = rollNumber;
    if (email !== undefined) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (status !== undefined) updateData.status = status;

    const [updated] = await db.update(menteesTable).set(updateData).where(eq(menteesTable.id, id)).returning();
    res.json(updated);
  } catch (err: any) {
    req.log.error({ err }, "Update mentee error");
    if (err.code === "23505") {
      res.status(400).json({ error: "Bad Request", message: "Mentee ID, roll number, or email already exists" });
      return;
    }
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [existing] = await db.select().from(menteesTable).where(eq(menteesTable.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: "Not Found", message: "Mentee not found" });
      return;
    }
    await db.delete(menteesTable).where(eq(menteesTable.id, id));
    res.json({ success: true, message: "Mentee deleted" });
  } catch (err) {
    req.log.error({ err }, "Delete mentee error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
