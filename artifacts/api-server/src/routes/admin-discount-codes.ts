import { Router } from "express";
import { db, discountCodesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAdminAuth, type AdminRequest } from "../middlewares/adminAuth";

const router = Router();
router.use("/admin", requireAdminAuth);

router.get("/admin/discount-codes", async (req: AdminRequest, res) => {
  try {
    const codes = await db.select().from(discountCodesTable).orderBy(desc(discountCodesTable.createdAt));
    res.json(codes);
  } catch (err) {
    req.log.error({ err }, "List discount codes error");
    res.status(500).json({ error: "Failed to fetch discount codes." });
  }
});

router.post("/admin/discount-codes", async (req: AdminRequest, res) => {
  const { code, name, discountType, discountValue, minOrderAmount, maxUses, active, startsAt, expiresAt } = req.body as {
    code: string; name: string; discountType: string; discountValue: number;
    minOrderAmount?: number; maxUses?: number; active?: boolean; startsAt?: string; expiresAt?: string;
  };
  if (!code || !name || !discountValue) {
    res.status(400).json({ error: "Code, name, and discount value are required." });
    return;
  }
  try {
    const [dc] = await db.insert(discountCodesTable).values({
      code: code.toUpperCase(), name, discountType: discountType ?? "percent",
      discountValue: discountValue.toString(),
      minOrderAmount: minOrderAmount ? minOrderAmount.toString() : null,
      maxUses: maxUses ?? null, active: active ?? true,
      startsAt: startsAt ? new Date(startsAt) : null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    }).returning();
    res.json(dc);
  } catch (err) {
    req.log.error({ err }, "Create discount code error");
    const msg = (err as { code?: string }).code === "23505" ? "Code already exists." : "Failed to create code.";
    res.status(msg.includes("exists") ? 409 : 500).json({ error: msg });
  }
});

router.put("/admin/discount-codes/:id", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  const { code, name, discountType, discountValue, minOrderAmount, maxUses, active, startsAt, expiresAt } = req.body as {
    code?: string; name?: string; discountType?: string; discountValue?: number;
    minOrderAmount?: number | null; maxUses?: number | null; active?: boolean; startsAt?: string | null; expiresAt?: string | null;
  };
  try {
    const updates: Partial<typeof discountCodesTable.$inferInsert> = {};
    if (code !== undefined) updates.code = code.toUpperCase();
    if (name !== undefined) updates.name = name;
    if (discountType !== undefined) updates.discountType = discountType;
    if (discountValue !== undefined) updates.discountValue = discountValue.toString();
    if (minOrderAmount !== undefined) updates.minOrderAmount = minOrderAmount ? minOrderAmount.toString() : null;
    if (maxUses !== undefined) updates.maxUses = maxUses;
    if (active !== undefined) updates.active = active;
    if (startsAt !== undefined) updates.startsAt = startsAt ? new Date(startsAt) : null;
    if (expiresAt !== undefined) updates.expiresAt = expiresAt ? new Date(expiresAt) : null;
    const [dc] = await db.update(discountCodesTable).set(updates).where(eq(discountCodesTable.id, id)).returning();
    if (!dc) { res.status(404).json({ error: "Discount code not found." }); return; }
    res.json(dc);
  } catch (err) {
    req.log.error({ err }, "Update discount code error");
    res.status(500).json({ error: "Failed to update code." });
  }
});

router.delete("/admin/discount-codes/:id", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  try {
    const [dc] = await db.delete(discountCodesTable).where(eq(discountCodesTable.id, id)).returning();
    if (!dc) { res.status(404).json({ error: "Discount code not found." }); return; }
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete discount code error");
    res.status(500).json({ error: "Failed to delete code." });
  }
});

export default router;
