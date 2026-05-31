import { Router } from "express";
import { db, supportQueriesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAdminAuth, type AdminRequest } from "../middlewares/adminAuth";

const router = Router();
router.use("/admin", requireAdminAuth);

router.get("/admin/support", async (req: AdminRequest, res) => {
  try {
    const { status } = req.query as { status?: string };
    let queries = await db.select().from(supportQueriesTable).orderBy(desc(supportQueriesTable.createdAt));
    if (status) queries = queries.filter(q => q.status === status);
    res.json(queries);
  } catch (err) {
    req.log.error({ err }, "List support queries error");
    res.status(500).json({ error: "Failed to fetch support queries." });
  }
});

router.get("/admin/support/:id", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  try {
    const [query] = await db.select().from(supportQueriesTable).where(eq(supportQueriesTable.id, id)).limit(1);
    if (!query) { res.status(404).json({ error: "Query not found." }); return; }
    res.json(query);
  } catch (err) {
    req.log.error({ err }, "Get support query error");
    res.status(500).json({ error: "Failed to fetch query." });
  }
});

router.post("/admin/support", async (req: AdminRequest, res) => {
  const { customerName, customerEmail, subject, message, userId } = req.body as {
    customerName: string; customerEmail: string; subject: string; message: string; userId?: number;
  };
  if (!customerName || !customerEmail || !subject || !message) {
    res.status(400).json({ error: "All fields are required." });
    return;
  }
  try {
    const [query] = await db.insert(supportQueriesTable).values({ customerName, customerEmail, subject, message, userId }).returning();
    res.json(query);
  } catch (err) {
    req.log.error({ err }, "Create support query error");
    res.status(500).json({ error: "Failed to create query." });
  }
});

router.post("/admin/support/:id/reply", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  const { reply } = req.body as { reply: string };
  if (!reply) { res.status(400).json({ error: "Reply text is required." }); return; }
  try {
    const [query] = await db.update(supportQueriesTable)
      .set({ adminReply: reply, status: "replied", repliedAt: new Date() })
      .where(eq(supportQueriesTable.id, id))
      .returning();
    if (!query) { res.status(404).json({ error: "Query not found." }); return; }
    res.json(query);
  } catch (err) {
    req.log.error({ err }, "Reply support query error");
    res.status(500).json({ error: "Failed to send reply." });
  }
});

router.patch("/admin/support/:id/status", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  const { status } = req.body as { status: string };
  try {
    const [query] = await db.update(supportQueriesTable).set({ status }).where(eq(supportQueriesTable.id, id)).returning();
    if (!query) { res.status(404).json({ error: "Query not found." }); return; }
    res.json(query);
  } catch (err) {
    req.log.error({ err }, "Update support status error");
    res.status(500).json({ error: "Failed to update status." });
  }
});

router.delete("/admin/support/:id", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  try {
    const [query] = await db.delete(supportQueriesTable).where(eq(supportQueriesTable.id, id)).returning();
    if (!query) { res.status(404).json({ error: "Query not found." }); return; }
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete support query error");
    res.status(500).json({ error: "Failed to delete query." });
  }
});

export default router;
