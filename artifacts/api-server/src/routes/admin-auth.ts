import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, adminUsersTable, adminSessionsTable, usersTable } from "@workspace/db";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomBytes } from "crypto";
import { logger } from "../lib/logger";

const JWT_SECRET = process.env.SESSION_SECRET ?? "engriva-secret-key";
const ADMIN_EMAIL = "engrivaofficial@gmail.com";

const router: IRouter = Router();

router.post("/admin/login", async (req, res): Promise<void> => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  const [user] = await db
    .select()
    .from(adminUsersTable)
    .where(eq(adminUsersTable.email, email.toLowerCase().trim()));

  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const token = randomBytes(32).toString("hex");

  await db.insert(adminSessionsTable).values({
    adminId: user.id,
    token,
  });

  req.log.info({ adminId: user.id }, "Admin login successful");
  res.json({ token, email: user.email });
});

router.get("/admin/verify", async (req, res): Promise<void> => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const token = auth.slice(7);

  const [session] = await db
    .select({ id: adminSessionsTable.id, adminId: adminSessionsTable.adminId })
    .from(adminSessionsTable)
    .where(eq(adminSessionsTable.token, token));

  if (!session) {
    res.status(401).json({ error: "Invalid or expired session" });
    return;
  }

  const [user] = await db
    .select({ id: adminUsersTable.id, email: adminUsersTable.email })
    .from(adminUsersTable)
    .where(eq(adminUsersTable.id, session.adminId));

  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }

  res.json({ valid: true, email: user.email });
});

router.post("/admin/logout", async (req, res): Promise<void> => {
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) {
    const token = auth.slice(7);
    await db.delete(adminSessionsTable).where(eq(adminSessionsTable.token, token));
  }
  res.json({ ok: true });
});

// POST /api/admin/auth-from-user — auto-login for already-authenticated admin user
router.post("/admin/auth-from-user", async (req, res): Promise<void> => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Not authenticated." });
    return;
  }
  const userToken = auth.slice(7);
  try {
    const payload = jwt.verify(userToken, JWT_SECRET) as { userId: number };
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, payload.userId)).limit(1);
    if (!user || user.email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      res.status(403).json({ error: "Not authorized." });
      return;
    }
    const [adminUser] = await db.select().from(adminUsersTable).where(eq(adminUsersTable.email, ADMIN_EMAIL.toLowerCase())).limit(1);
    if (!adminUser) {
      res.status(403).json({ error: "Admin account not found." });
      return;
    }
    const token = randomBytes(32).toString("hex");
    await db.insert(adminSessionsTable).values({ adminId: adminUser.id, token });
    req.log.info({ adminId: adminUser.id }, "Admin auto-login via user session");
    res.json({ token, email: adminUser.email });
  } catch {
    res.status(401).json({ error: "Invalid or expired session." });
  }
});

export async function seedAdminUser(email: string, plainPassword: string): Promise<void> {
  const existing = await db
    .select({ id: adminUsersTable.id })
    .from(adminUsersTable)
    .where(eq(adminUsersTable.email, email.toLowerCase().trim()));

  if (existing.length > 0) {
    logger.info({ email }, "Admin user already exists, skipping seed");
    return;
  }

  const passwordHash = await bcrypt.hash(plainPassword, 12);
  await db.insert(adminUsersTable).values({ email: email.toLowerCase().trim(), passwordHash });
  logger.info({ email }, "Admin user created");
}

export default router;
