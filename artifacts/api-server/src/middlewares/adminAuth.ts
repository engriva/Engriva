import type { Request, Response, NextFunction } from "express";
import { db, adminSessionsTable, adminUsersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export interface AdminRequest extends Request {
  adminId?: number;
  adminEmail?: string;
}

export async function requireAdminAuth(req: AdminRequest, res: Response, next: NextFunction): Promise<void> {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Admin authentication required." });
    return;
  }
  const token = auth.slice(7);
  try {
    const [session] = await db
      .select({ id: adminSessionsTable.id, adminId: adminSessionsTable.adminId })
      .from(adminSessionsTable)
      .where(eq(adminSessionsTable.token, token))
      .limit(1);
    if (!session) {
      res.status(401).json({ error: "Invalid or expired session." });
      return;
    }
    const [admin] = await db
      .select({ id: adminUsersTable.id, email: adminUsersTable.email })
      .from(adminUsersTable)
      .where(eq(adminUsersTable.id, session.adminId))
      .limit(1);
    if (!admin) {
      res.status(401).json({ error: "Admin not found." });
      return;
    }
    req.adminId = admin.id;
    req.adminEmail = admin.email;
    next();
  } catch (err) {
    req.log?.error({ err }, "Admin auth error");
    res.status(500).json({ error: "Authentication error." });
  }
}
