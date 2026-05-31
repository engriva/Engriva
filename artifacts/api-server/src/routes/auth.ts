import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "@workspace/db";
import { usersTable, otpCodesTable, userSessionsTable } from "@workspace/db";
import { eq, and, gt } from "drizzle-orm";
import { sendOtpEmail, sendWelcomeEmail, sendPasswordResetNotificationEmail } from "../services/email";

const router = Router();
const JWT_SECRET = process.env.SESSION_SECRET ?? "engriva-secret-key";
const OTP_EXPIRY_MINUTES = 10;

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function generateToken(userId: number): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "30d" });
}

async function saveOtp(email: string, type: string): Promise<string> {
  const code = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
  await db.delete(otpCodesTable).where(
    and(eq(otpCodesTable.email, email), eq(otpCodesTable.type, type))
  );
  await db.insert(otpCodesTable).values({ email, code, type, expiresAt });
  return code;
}

async function verifyOtp(email: string, code: string, type: string): Promise<boolean> {
  const [otp] = await db
    .select()
    .from(otpCodesTable)
    .where(
      and(
        eq(otpCodesTable.email, email),
        eq(otpCodesTable.code, code),
        eq(otpCodesTable.type, type),
        eq(otpCodesTable.used, false),
        gt(otpCodesTable.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!otp) return false;
  await db.update(otpCodesTable).set({ used: true }).where(eq(otpCodesTable.id, otp.id));
  return true;
}

// POST /api/auth/register
router.post("/auth/register", async (req, res) => {
  const { email, password, name } = req.body as { email: string; password: string; name?: string };
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters." });
    return;
  }
  try {
    const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (existing) {
      if (!existing.verified) {
        const code = await saveOtp(email, "verify_email");
        await sendOtpEmail(email, code, "verify");
        res.json({ status: "otp_sent", message: "Account exists but unverified. New OTP sent." });
      } else {
        res.status(409).json({ error: "That email address is already registered." });
      }
      return;
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await db.insert(usersTable).values({ email, passwordHash, name: name ?? null, verified: false });
    const code = await saveOtp(email, "verify_email");
    await sendOtpEmail(email, code, "verify");
    res.json({ status: "otp_sent", message: "OTP sent to your email. Please verify." });
  } catch (err) {
    req.log.error({ err }, "Register error");
    res.status(500).json({ error: "Registration failed. Please try again." });
  }
});

// POST /api/auth/verify-email
router.post("/auth/verify-email", async (req, res) => {
  const { email, code } = req.body as { email: string; code: string };
  if (!email || !code) {
    res.status(400).json({ error: "Email and OTP code are required." });
    return;
  }
  try {
    const valid = await verifyOtp(email, code, "verify_email");
    if (!valid) {
      res.status(400).json({ error: "Invalid or expired OTP. Please try again." });
      return;
    }
    const [user] = await db.update(usersTable).set({ verified: true }).where(eq(usersTable.email, email)).returning();
    const token = generateToken(user.id);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await db.insert(userSessionsTable).values({ userId: user.id, token, expiresAt });
    sendWelcomeEmail(email, user.name ?? undefined).catch(() => {});
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    req.log.error({ err }, "Verify email error");
    res.status(500).json({ error: "Verification failed. Please try again." });
  }
});

// POST /api/auth/login
router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (!user) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }
    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }
    if (!user.verified) {
      const code = await saveOtp(email, "verify_email");
      await sendOtpEmail(email, code, "verify");
      res.status(403).json({ error: "Email not verified. A new OTP has been sent.", code: "NOT_VERIFIED" });
      return;
    }
    const token = generateToken(user.id);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await db.insert(userSessionsTable).values({ userId: user.id, token, expiresAt });
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ error: "Login failed. Please try again." });
  }
});

// GET /api/auth/me
router.get("/auth/me", async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Not authenticated." });
    return;
  }
  const token = auth.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: number };
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, payload.userId)).limit(1);
    if (!user) {
      res.status(401).json({ error: "User not found." });
      return;
    }
    res.json({ id: user.id, email: user.email, name: user.name });
  } catch {
    res.status(401).json({ error: "Invalid or expired session." });
  }
});

// POST /api/auth/logout
router.post("/auth/logout", async (req, res) => {
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) {
    const token = auth.slice(7);
    await db.delete(userSessionsTable).where(eq(userSessionsTable.token, token)).catch(() => {});
  }
  res.json({ success: true });
});

// POST /api/auth/forgot-password
router.post("/auth/forgot-password", async (req, res) => {
  const { email } = req.body as { email: string };
  if (!email) {
    res.status(400).json({ error: "Email is required." });
    return;
  }
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (!user) {
      res.json({ status: "otp_sent", message: "If that email is registered, a reset code has been sent." });
      return;
    }
    const code = await saveOtp(email, "reset_password");
    await sendOtpEmail(email, code, "reset");
    res.json({ status: "otp_sent", message: "Password reset OTP sent to your email." });
  } catch (err) {
    req.log.error({ err }, "Forgot password error");
    res.status(500).json({ error: "Failed to send reset OTP. Please try again." });
  }
});

// POST /api/auth/reset-password
router.post("/auth/reset-password", async (req, res) => {
  const { email, code, password } = req.body as { email: string; code: string; password: string };
  if (!email || !code || !password) {
    res.status(400).json({ error: "Email, OTP code, and new password are required." });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters." });
    return;
  }
  try {
    const valid = await verifyOtp(email, code, "reset_password");
    if (!valid) {
      res.status(400).json({ error: "Invalid or expired OTP. Please try again." });
      return;
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await db.update(usersTable).set({ passwordHash }).where(eq(usersTable.email, email));
    await db.delete(userSessionsTable).where(
      eq(userSessionsTable.userId,
        (await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.email, email)).limit(1))[0]?.id ?? 0
      )
    );
    sendPasswordResetNotificationEmail(email).catch(() => {});
    res.json({ success: true, message: "Password reset successfully." });
  } catch (err) {
    req.log.error({ err }, "Reset password error");
    res.status(500).json({ error: "Password reset failed. Please try again." });
  }
});

export default router;
