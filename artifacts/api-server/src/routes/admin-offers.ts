import { Router } from "express";
import { db, offersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAdminAuth, type AdminRequest } from "../middlewares/adminAuth";

const router = Router();
router.use("/admin", requireAdminAuth);

router.get("/admin/offers", async (req: AdminRequest, res) => {
  try {
    const offers = await db.select().from(offersTable).orderBy(desc(offersTable.id));
    res.json(offers);
  } catch (err) {
    req.log.error({ err }, "List offers error");
    res.status(500).json({ error: "Failed to fetch offers." });
  }
});

router.post("/admin/offers", async (req: AdminRequest, res) => {
  const { title, discountPercent, imageUrl, description, validUntil } = req.body as {
    title: string; discountPercent: number; imageUrl: string; description: string; validUntil?: string;
  };
  if (!title || !discountPercent || !imageUrl || !description) {
    res.status(400).json({ error: "All required fields must be provided." });
    return;
  }
  try {
    const [offer] = await db.insert(offersTable).values({ title, discountPercent, imageUrl, description, validUntil }).returning();
    res.json(offer);
  } catch (err) {
    req.log.error({ err }, "Create offer error");
    res.status(500).json({ error: "Failed to create offer." });
  }
});

router.put("/admin/offers/:id", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  const { title, discountPercent, imageUrl, description, validUntil } = req.body as {
    title?: string; discountPercent?: number; imageUrl?: string; description?: string; validUntil?: string | null;
  };
  try {
    const updates: Partial<typeof offersTable.$inferInsert> = {};
    if (title !== undefined) updates.title = title;
    if (discountPercent !== undefined) updates.discountPercent = discountPercent;
    if (imageUrl !== undefined) updates.imageUrl = imageUrl;
    if (description !== undefined) updates.description = description;
    if (validUntil !== undefined) updates.validUntil = validUntil;
    const [offer] = await db.update(offersTable).set(updates).where(eq(offersTable.id, id)).returning();
    if (!offer) { res.status(404).json({ error: "Offer not found." }); return; }
    res.json(offer);
  } catch (err) {
    req.log.error({ err }, "Update offer error");
    res.status(500).json({ error: "Failed to update offer." });
  }
});

router.delete("/admin/offers/:id", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  try {
    const [offer] = await db.delete(offersTable).where(eq(offersTable.id, id)).returning();
    if (!offer) { res.status(404).json({ error: "Offer not found." }); return; }
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete offer error");
    res.status(500).json({ error: "Failed to delete offer." });
  }
});

export default router;
