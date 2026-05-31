import { Router } from "express";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { db, usersTable, userSessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";

const router = Router();
const JWT_SECRET = process.env.SESSION_SECRET ?? "engriva-secret-key";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID ?? "";
const client = new OAuth2Client(GOOGLE_CLIENT_ID);

function generateToken(userId: number): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "30d" });
}

// POST /api/auth/google
router.post("/auth/google", async (req, res): Promise<void> => {
  const { credential } = req.body as { credential?: string };

  if (!credential) {
    res.status(400).json({ error: "Google credential is required." });
    return;
  }

  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload?.email) {
      res.status(400).json({ error: "Invalid Google token." });
      return;
    }

    const { email, name, sub: googleId } = payload;

    let [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);

    if (!user) {
      // New user — create account (auto-verified via Google)
      const randomPw = randomBytes(32).toString("hex");
      const passwordHash = await bcrypt.hash(randomPw, 12);
      [user] = await db
        .insert(usersTable)
        .values({
          email,
          passwordHash,
          name: name ?? null,
          verified: true,
          role: "customer",
        })
        .returning();
      req.log.info({ email }, "New user created via Google OAuth");
    } else if (!user.verified) {
      // Existing unverified user — verify them via Google
      [user] = await db
        .update(usersTable)
        .set({ verified: true, name: user.name ?? name ?? null })
        .where(eq(usersTable.id, user.id))
        .returning();
    }

    if (user.blocked) {
      res.status(403).json({ error: "Your account has been suspended." });
      return;
    }

    const token = generateToken(user.id);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await db.insert(userSessionsTable).values({ userId: user.id, token, expiresAt });

    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    req.log.error({ err }, "Google auth error");
    res.status(401).json({ error: "Google sign-in failed. Please try again." });
  }
});

export default router;
