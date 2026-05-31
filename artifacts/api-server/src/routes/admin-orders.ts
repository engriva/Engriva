import { Router } from "express";
import { db, ordersTable, orderItemsTable } from "@workspace/db";
import { eq, desc, and, gte, lte, inArray } from "drizzle-orm";
import { requireAdminAuth, type AdminRequest } from "../middlewares/adminAuth";
import { randomBytes } from "crypto";

const router = Router();
router.use("/admin", requireAdminAuth);

function generateOrderNumber(): string {
  return `ORD-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;
}

router.get("/admin/orders", async (req: AdminRequest, res) => {
  try {
    const { status, from, to } = req.query as Record<string, string>;
    let orders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
    if (status) orders = orders.filter(o => o.status === status);
    if (from) orders = orders.filter(o => new Date(o.createdAt) >= new Date(from));
    if (to) orders = orders.filter(o => new Date(o.createdAt) <= new Date(to + "T23:59:59Z"));
    res.json(orders);
  } catch (err) {
    req.log.error({ err }, "List orders error");
    res.status(500).json({ error: "Failed to fetch orders." });
  }
});

router.get("/admin/orders/:id", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  try {
    const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, id)).limit(1);
    if (!order) { res.status(404).json({ error: "Order not found." }); return; }
    const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, id));
    res.json({ ...order, items });
  } catch (err) {
    req.log.error({ err }, "Get order error");
    res.status(500).json({ error: "Failed to fetch order." });
  }
});

router.post("/admin/orders", async (req: AdminRequest, res) => {
  const { customerName, customerEmail, customerPhone, shippingAddress, city, state, pincode, notes, items } = req.body as {
    customerName: string; customerEmail: string; customerPhone?: string;
    shippingAddress?: string; city?: string; state?: string; pincode?: string;
    notes?: string; items?: { productName: string; price: number; quantity: number; imageUrl?: string; productId?: number }[];
  };
  if (!customerName || !customerEmail) {
    res.status(400).json({ error: "Customer name and email are required." });
    return;
  }
  try {
    const totalAmount = (items ?? []).reduce((sum, i) => sum + i.price * i.quantity, 0);
    const [order] = await db.insert(ordersTable).values({
      orderNumber: generateOrderNumber(),
      customerName, customerEmail, customerPhone, shippingAddress, city, state, pincode, notes,
      totalAmount: totalAmount.toString(),
      status: "pending",
    }).returning();
    if (items?.length) {
      await db.insert(orderItemsTable).values(
        items.map(i => ({ orderId: order.id, productName: i.productName, price: i.price.toString(), quantity: i.quantity, imageUrl: i.imageUrl, productId: i.productId }))
      );
    }
    res.json(order);
  } catch (err) {
    req.log.error({ err }, "Create order error");
    res.status(500).json({ error: "Failed to create order." });
  }
});

router.patch("/admin/orders/:id", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  const { status, adminNotes } = req.body as { status?: string; adminNotes?: string };
  try {
    const updates: Partial<typeof ordersTable.$inferInsert> = { updatedAt: new Date() };
    if (status) updates.status = status;
    if (adminNotes !== undefined) updates.adminNotes = adminNotes;
    const [order] = await db.update(ordersTable).set(updates).where(eq(ordersTable.id, id)).returning();
    if (!order) { res.status(404).json({ error: "Order not found." }); return; }
    res.json(order);
  } catch (err) {
    req.log.error({ err }, "Update order error");
    res.status(500).json({ error: "Failed to update order." });
  }
});

router.delete("/admin/orders/:id", async (req: AdminRequest, res) => {
  const id = Number(req.params.id);
  try {
    await db.delete(orderItemsTable).where(eq(orderItemsTable.orderId, id));
    const [order] = await db.delete(ordersTable).where(eq(ordersTable.id, id)).returning();
    if (!order) { res.status(404).json({ error: "Order not found." }); return; }
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete order error");
    res.status(500).json({ error: "Failed to delete order." });
  }
});

export default router;
