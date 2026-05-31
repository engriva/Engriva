import { Router } from "express";
import { db, usersTable, userSessionsTable } from "@workspace/db";
import { eq, like, desc, or } from "drizzle-orm";
import { requireAdminAuth, type AdminRequest } from "../middlewares/adminAuth";

const router = Router();
router.use("/admin", requireAdminAuth);

router.get("/admin/users", async (req: AdminRequest, res) => {
  try {
    const search = req.query.search as string | undefined;
    const blocked = req.query.blocked as string | undefined;
    let users = await db
      .select({ id: usersTable.id, email: usersTable.email, name: usersTable.name, verified: usersTable.verified, blocked: usersTable.blocked, role: usersTable.role, createdAt: usersTable.createdAt })
      .from(usersTable)
      .orderBy(desc(usersTable.createdAt));
    if (search) {
      const q = search.toLowerCase();
      users = users.filter(u => u.email.toLowerCase().includes(q) || (u.name ?? "").toLowerCase().includes(q));
    }
    if (blocked === "true") users = users.filter(u => u.blocked);
    if (blocked === "false") users = users.filter(u => !u.blocked);
    res.json(users);
  } catch (err) {
    req.log.error({ err }, "List users error");
    res.status(500).json({ error: "Failed to fetch users." });
  }
});

router.patch("/admin/users/:id", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  const { blocked, role, name } = req.body as { blocked?: boolean; role?: string; name?: string };
  try {
    const updates: Partial<typeof usersTable.$inferInsert> = {};
    if (blocked !== undefined) updates.blocked = blocked;
    if (role !== undefined) updates.role = role;
    if (name !== undefined) updates.name = name;
    const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, id)).returning();
    if (!user) { res.status(404).json({ error: "User not found." }); return; }
    res.json({ id: user.id, email: user.email, name: user.name, blocked: user.blocked, role: user.role });
  } catch (err) {
    req.log.error({ err }, "Update user error");
    res.status(500).json({ error: "Failed to update user." });
  }
});

router.delete("/admin/users/:id", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  try {
    await db.delete(userSessionsTable).where(eq(userSessionsTable.userId, id));
    const [user] = await db.delete(usersTable).where(eq(usersTable.id, id)).returning();
    if (!user) { res.status(404).json({ error: "User not found." }); return; }
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete user error");
    res.status(500).json({ error: "Failed to delete user." });
  }
});

export default router;
