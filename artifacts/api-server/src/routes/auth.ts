import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable, mentorsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: "Bad Request", message: "Username and password are required" });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username)).limit(1);
    if (!user) {
      res.status(401).json({ error: "Unauthorized", message: "Invalid credentials" });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Unauthorized", message: "Invalid credentials" });
      return;
    }

    let mentorId: number | undefined;
    if (user.role === "mentor") {
      const [mentor] = await db.select().from(mentorsTable).where(eq(mentorsTable.userId, user.id)).limit(1);
      mentorId = mentor?.id;
    }

    req.session.userId = user.id;
    req.session.username = user.username;
    req.session.role = user.role as "admin" | "mentor";
    req.session.name = user.name;
    req.session.mentorId = mentorId;

    res.json({
      user: { id: user.id, username: user.username, role: user.role, name: user.name, mentorId },
      message: "Login successful",
    });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ error: "Internal Server Error", message: "Login failed" });
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true, message: "Logged out" });
  });
});

router.get("/me", requireAuth, async (req, res) => {
  res.json({
    id: req.session.userId,
    username: req.session.username,
    role: req.session.role,
    name: req.session.name,
    mentorId: req.session.mentorId,
  });
});

export default router;
