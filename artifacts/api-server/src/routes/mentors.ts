import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { mentorsTable, usersTable } from "@workspace/db/schema";
import { eq, and, ilike, or } from "drizzle-orm";
import { requireAdmin, requireAuth } from "../lib/auth";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const { department, status, search } = req.query as Record<string, string>;
    let query = db.select().from(mentorsTable).$dynamic();

    const conditions = [];
    if (department) conditions.push(eq(mentorsTable.department, department));
    if (status) conditions.push(eq(mentorsTable.status, status as "active" | "inactive"));
    if (search) {
      conditions.push(
        or(
          ilike(mentorsTable.name, `%${search}%`),
          ilike(mentorsTable.email, `%${search}%`),
          ilike(mentorsTable.mentorId, `%${search}%`),
        )!
      );
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const mentors = await query;
    res.json(mentors);
  } catch (err) {
    req.log.error({ err }, "Get mentors error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.post("/", requireAdmin, async (req, res) => {
  try {
    const { mentorId, name, department, designation, email, phone, username, password, status } = req.body;

    if (!mentorId || !name || !department || !designation || !email || !phone || !username || !password) {
      res.status(400).json({ error: "Bad Request", message: "All required fields must be provided" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [user] = await db.insert(usersTable).values({
      username,
      passwordHash,
      role: "mentor",
      name,
    }).returning();

    const [mentor] = await db.insert(mentorsTable).values({
      mentorId,
      name,
      department,
      designation,
      email,
      phone,
      username,
      status: status || "active",
      userId: user.id,
    }).returning();

    res.status(201).json(mentor);
  } catch (err: any) {
    req.log.error({ err }, "Create mentor error");
    if (err.code === "23505") {
      res.status(400).json({ error: "Bad Request", message: "Mentor ID, email, or username already exists" });
      return;
    }
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [mentor] = await db.select().from(mentorsTable).where(eq(mentorsTable.id, id)).limit(1);
    if (!mentor) {
      res.status(404).json({ error: "Not Found", message: "Mentor not found" });
      return;
    }
    res.json(mentor);
  } catch (err) {
    req.log.error({ err }, "Get mentor error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.put("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { mentorId, name, department, designation, email, phone, username, password, status } = req.body;

    const [existing] = await db.select().from(mentorsTable).where(eq(mentorsTable.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: "Not Found", message: "Mentor not found" });
      return;
    }

    const updateData: Partial<typeof mentorsTable.$inferInsert> = {};
    if (mentorId !== undefined) updateData.mentorId = mentorId;
    if (name !== undefined) updateData.name = name;
    if (department !== undefined) updateData.department = department;
    if (designation !== undefined) updateData.designation = designation;
    if (email !== undefined) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (username !== undefined) updateData.username = username;
    if (status !== undefined) updateData.status = status;

    const [updated] = await db.update(mentorsTable).set(updateData).where(eq(mentorsTable.id, id)).returning();

    if (existing.userId && (name || username || password)) {
      const userUpdate: Partial<typeof usersTable.$inferInsert> = {};
      if (name) userUpdate.name = name;
      if (username) userUpdate.username = username;
      if (password) userUpdate.passwordHash = await bcrypt.hash(password, 10);
      await db.update(usersTable).set(userUpdate).where(eq(usersTable.id, existing.userId));
    }

    res.json(updated);
  } catch (err: any) {
    req.log.error({ err }, "Update mentor error");
    if (err.code === "23505") {
      res.status(400).json({ error: "Bad Request", message: "Mentor ID, email, or username already exists" });
      return;
    }
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [existing] = await db.select().from(mentorsTable).where(eq(mentorsTable.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: "Not Found", message: "Mentor not found" });
      return;
    }

    await db.delete(mentorsTable).where(eq(mentorsTable.id, id));

    if (existing.userId) {
      await db.delete(usersTable).where(eq(usersTable.id, existing.userId));
    }

    res.json({ success: true, message: "Mentor deleted" });
  } catch (err) {
    req.log.error({ err }, "Delete mentor error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
