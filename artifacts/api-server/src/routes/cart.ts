import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, cartTable, productsTable } from "@workspace/db";
import {
  AddToCartBody,
  RemoveFromCartParams,
  GetCartResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/cart", async (_req, res): Promise<void> => {
  const items = await db.select().from(cartTable);
  const result = items.map((item) => ({
    ...item,
    price: parseFloat(item.price),
  }));
  res.json(GetCartResponse.parse(result));
});

router.post("/cart", async (req, res): Promise<void> => {
  const parsed = AddToCartBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, parsed.data.productId));
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const [item] = await db.insert(cartTable).values({
    productId: parsed.data.productId,
    productName: product.name,
    price: product.price,
    quantity: parsed.data.quantity,
    imageUrl: product.imageUrl,
  }).returning();

  res.status(201).json({
    ...item,
    price: parseFloat(item.price),
  });
});

router.delete("/cart/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = RemoveFromCartParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(cartTable).where(eq(cartTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
