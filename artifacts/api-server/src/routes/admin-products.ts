import { Router } from "express";
import { db, productsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAdminAuth, type AdminRequest } from "../middlewares/adminAuth";

const router = Router();
router.use("/admin", requireAdminAuth);

router.get("/admin/products", async (req: AdminRequest, res) => {
  try {
    const products = await db.select().from(productsTable).orderBy(desc(productsTable.id));
    res.json(products);
  } catch (err) {
    req.log.error({ err }, "List products error");
    res.status(500).json({ error: "Failed to fetch products." });
  }
});

router.post("/admin/products", async (req: AdminRequest, res) => {
  const { name, description, price, originalPrice, categoryId, imageUrl, featured, comingSoon, badge } = req.body as {
    name: string; description?: string; price: number; originalPrice?: number;
    categoryId: number; imageUrl: string; featured?: boolean; comingSoon?: boolean; badge?: string;
  };
  if (!name || !price || !categoryId || !imageUrl) {
    res.status(400).json({ error: "Name, price, category, and image URL are required." });
    return;
  }
  try {
    const [product] = await db.insert(productsTable).values({
      name, description, price: price.toString(),
      originalPrice: originalPrice ? originalPrice.toString() : null,
      categoryId, imageUrl,
      featured: featured ?? false,
      comingSoon: comingSoon ?? false,
      badge: badge ?? null,
    }).returning();
    res.json(product);
  } catch (err) {
    req.log.error({ err }, "Create product error");
    res.status(500).json({ error: "Failed to create product." });
  }
});

router.put("/admin/products/:id", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  const { name, description, price, originalPrice, categoryId, imageUrl, featured, comingSoon, badge } = req.body as {
    name?: string; description?: string; price?: number; originalPrice?: number | null;
    categoryId?: number; imageUrl?: string; featured?: boolean; comingSoon?: boolean; badge?: string | null;
  };
  try {
    const updates: Partial<typeof productsTable.$inferInsert> = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (price !== undefined) updates.price = price.toString();
    if (originalPrice !== undefined) updates.originalPrice = originalPrice ? originalPrice.toString() : null;
    if (categoryId !== undefined) updates.categoryId = categoryId;
    if (imageUrl !== undefined) updates.imageUrl = imageUrl;
    if (featured !== undefined) updates.featured = featured;
    if (comingSoon !== undefined) updates.comingSoon = comingSoon;
    if (badge !== undefined) updates.badge = badge;
    const [product] = await db.update(productsTable).set(updates).where(eq(productsTable.id, id)).returning();
    if (!product) { res.status(404).json({ error: "Product not found." }); return; }
    res.json(product);
  } catch (err) {
    req.log.error({ err }, "Update product error");
    res.status(500).json({ error: "Failed to update product." });
  }
});

router.delete("/admin/products/:id", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  try {
    const [product] = await db.delete(productsTable).where(eq(productsTable.id, id)).returning();
    if (!product) { res.status(404).json({ error: "Product not found." }); return; }
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete product error");
    res.status(500).json({ error: "Failed to delete product." });
  }
});

export default router;
