import { Router } from "express";
import { db, ordersTable, usersTable, productsTable, supportQueriesTable } from "@workspace/db";
import { desc, gte, lte, and, eq } from "drizzle-orm";
import { requireAdminAuth, type AdminRequest } from "../middlewares/adminAuth";

const router = Router();
router.use("/admin", requireAdminAuth);

router.get("/admin/dashboard", async (req: AdminRequest, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [orders, users, products, pendingSupport] = await Promise.all([
      db.select().from(ordersTable),
      db.select({ id: usersTable.id, createdAt: usersTable.createdAt, blocked: usersTable.blocked }).from(usersTable),
      db.select({ id: productsTable.id }).from(productsTable),
      db.select({ id: supportQueriesTable.id }).from(supportQueriesTable).where(eq(supportQueriesTable.status, "pending")),
    ]);

    const totalRevenue = orders
      .filter(o => o.status === "completed")
      .reduce((sum, o) => sum + parseFloat(o.totalAmount), 0);

    const pendingOrders = orders.filter(o => o.status === "pending").length;
    const todayOrders = orders.filter(o => new Date(o.createdAt) >= today).length;
    const newUsersToday = users.filter(u => new Date(u.createdAt) >= today).length;

    const recentOrders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt)).limit(5);

    res.json({
      totalUsers: users.length,
      blockedUsers: users.filter(u => u.blocked).length,
      newUsersToday,
      totalProducts: products.length,
      totalOrders: orders.length,
      pendingOrders,
      todayOrders,
      totalRevenue,
      pendingSupport: pendingSupport.length,
      recentOrders,
    });
  } catch (err) {
    req.log.error({ err }, "Dashboard stats error");
    res.status(500).json({ error: "Failed to fetch dashboard stats." });
  }
});

router.get("/admin/reports", async (req: AdminRequest, res) => {
  try {
    const { period, from, to } = req.query as { period?: string; from?: string; to?: string };

    let startDate: Date;
    let endDate = new Date();
    endDate.setHours(23, 59, 59, 999);

    if (from && to) {
      startDate = new Date(from);
      endDate = new Date(to);
      endDate.setHours(23, 59, 59, 999);
    } else {
      startDate = new Date();
      if (period === "daily") {
        startDate.setHours(0, 0, 0, 0);
      } else if (period === "weekly") {
        startDate.setDate(startDate.getDate() - 7);
        startDate.setHours(0, 0, 0, 0);
      } else if (period === "monthly") {
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
      } else if (period === "annual") {
        startDate = new Date(startDate.getFullYear(), 0, 1);
      } else {
        startDate.setDate(startDate.getDate() - 30);
        startDate.setHours(0, 0, 0, 0);
      }
    }

    const [orders, newUsers] = await Promise.all([
      db.select().from(ordersTable),
      db.select({ id: usersTable.id, createdAt: usersTable.createdAt }).from(usersTable),
    ]);

    const filteredOrders = orders.filter(o => {
      const d = new Date(o.createdAt);
      return d >= startDate && d <= endDate;
    });

    const filteredUsers = newUsers.filter(u => {
      const d = new Date(u.createdAt);
      return d >= startDate && d <= endDate;
    });

    const revenue = filteredOrders
      .filter(o => o.status === "completed")
      .reduce((sum, o) => sum + parseFloat(o.totalAmount), 0);

    const ordersByStatus = filteredOrders.reduce<Record<string, number>>((acc, o) => {
      acc[o.status] = (acc[o.status] ?? 0) + 1;
      return acc;
    }, {});

    const daily: Record<string, { orders: number; revenue: number }> = {};
    for (const o of filteredOrders) {
      const day = new Date(o.createdAt).toISOString().split("T")[0];
      if (!daily[day]) daily[day] = { orders: 0, revenue: 0 };
      daily[day].orders++;
      if (o.status === "completed") daily[day].revenue += parseFloat(o.totalAmount);
    }

    const chart = Object.entries(daily)
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      period: period ?? "custom",
      from: startDate.toISOString().split("T")[0],
      to: endDate.toISOString().split("T")[0],
      totalOrders: filteredOrders.length,
      totalRevenue: revenue,
      newUsers: filteredUsers.length,
      ordersByStatus,
      chart,
    });
  } catch (err) {
    req.log.error({ err }, "Reports error");
    res.status(500).json({ error: "Failed to generate report." });
  }
});

export default router;
