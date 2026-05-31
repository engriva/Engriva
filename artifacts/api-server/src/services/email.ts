import nodemailer from "nodemailer";
import { logger } from "../lib/logger";

const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = Number(process.env.SMTP_PORT ?? 587);
const SMTP_SECURE = process.env.SMTP_SECURE === "true";
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const SMTP_FROM = process.env.SMTP_FROM ?? "Engriva <noreply@engriva.com>";
const SMTP_FROM_NAME = process.env.SMTP_FROM_NAME ?? "Engriva";
const APP_URL = process.env.APP_URL ?? "https://engriva.replit.app";

function isConfigured(): boolean {
  return !!(SMTP_HOST && SMTP_USER && SMTP_PASS);
}

function createTransport() {
  if (!isConfigured()) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

export async function verifyEmailConnection(): Promise<boolean> {
  const transport = createTransport();
  if (!transport) {
    logger.warn("Email service not configured — SMTP_HOST, SMTP_USER, SMTP_PASS are required.");
    return false;
  }
  try {
    await transport.verify();
    logger.info({ host: SMTP_HOST, port: SMTP_PORT }, "Email service connected");
    return true;
  } catch (err) {
    logger.error({ err }, "Email service connection failed");
    return false;
  }
}

async function send(to: string, subject: string, html: string): Promise<void> {
  const transport = createTransport();
  if (!transport) {
    logger.warn({ to, subject }, "Email not sent — SMTP not configured");
    return;
  }
  await transport.sendMail({ from: SMTP_FROM, to, subject, html });
  logger.info({ to, subject }, "Email sent");
}

function baseTemplate(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>${title}</title>
<style>
  body { margin:0; padding:0; background:#f7f3ef; font-family:'Segoe UI',Arial,sans-serif; }
  .wrapper { max-width:560px; margin:40px auto; background:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,0.07); }
  .header { background:#c05c30; padding:28px 36px; text-align:center; }
  .header img { height:36px; }
  .header h1 { margin:12px 0 0; color:#fff; font-size:1.3rem; font-weight:700; letter-spacing:0.03em; }
  .body { padding:32px 36px; color:#2a1a0e; font-size:0.95rem; line-height:1.7; }
  .body h2 { margin:0 0 12px; font-size:1.15rem; color:#2a1a0e; }
  .body p { margin:0 0 16px; }
  .btn { display:inline-block; margin:8px 0 20px; padding:12px 28px; background:#c05c30; color:#fff !important; text-decoration:none; border-radius:8px; font-weight:600; font-size:0.95rem; }
  .otp { display:inline-block; margin:12px 0 20px; padding:14px 36px; background:#fff7f4; border:2px solid #c05c30; border-radius:10px; font-size:2rem; font-weight:700; color:#c05c30; letter-spacing:0.35em; }
  .divider { border:none; border-top:1px solid #ede8e2; margin:24px 0; }
  .footer { background:#faf7f4; padding:20px 36px; text-align:center; color:#8a7060; font-size:0.8rem; border-top:1px solid #ede8e2; }
  .footer a { color:#c05c30; text-decoration:none; }
</style>
</head>
<body>
<div class="wrapper">
  <div class="header">
    <div style="font-size:1.6rem;font-weight:800;color:#fff;letter-spacing:0.08em;">ENGRIVA</div>
    <h1>${title}</h1>
  </div>
  <div class="body">${body}</div>
  <div class="footer">
    &copy; ${new Date().getFullYear()} ${SMTP_FROM_NAME}. All rights reserved.<br/>
    <a href="${APP_URL}">${APP_URL}</a>
  </div>
</div>
</body>
</html>`;
}

export async function sendWelcomeEmail(to: string, name?: string): Promise<void> {
  const displayName = name ?? to.split("@")[0];
  const body = `
    <h2>Welcome to Engriva, ${displayName}! 🎉</h2>
    <p>Thank you for creating your account. We're thrilled to have you join our community of craft and engraving enthusiasts.</p>
    <p>Explore our handcrafted collection — wall art, ceiling lights, jewellery, and custom engraved pieces made with precision and passion.</p>
    <a class="btn" href="${APP_URL}">Start Exploring →</a>
    <hr class="divider"/>
    <p style="color:#8a7060;font-size:0.875rem;">If you didn't create this account, you can safely ignore this email.</p>
  `;
  await send(to, `Welcome to ${SMTP_FROM_NAME}!`, baseTemplate("Welcome aboard!", body));
}

export async function sendPasswordResetNotificationEmail(to: string): Promise<void> {
  const body = `
    <h2>Your password was changed</h2>
    <p>We're letting you know that the password for your Engriva account (<strong>${to}</strong>) was successfully changed.</p>
    <p>If you made this change, no further action is needed.</p>
    <p><strong>Didn't change your password?</strong> Please reset it immediately and contact us.</p>
    <a class="btn" href="${APP_URL}/forgot-password">Reset Password →</a>
  `;
  await send(to, "Your Engriva password was changed", baseTemplate("Password Changed", body));
}

export async function sendOrderConfirmationEmail(
  to: string,
  orderId: string,
  items: { name: string; qty: number; price: number }[],
  total: number,
): Promise<void> {
  const rows = items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #ede8e2">${i.name}</td><td style="padding:8px 0;border-bottom:1px solid #ede8e2;text-align:center">${i.qty}</td><td style="padding:8px 0;border-bottom:1px solid #ede8e2;text-align:right">₹${i.price.toLocaleString()}</td></tr>`,
    )
    .join("");

  const body = `
    <h2>Order Confirmed ✅</h2>
    <p>Thank you for your order! Here's a summary:</p>
    <p style="background:#f7f3ef;padding:10px 14px;border-radius:8px;font-size:0.875rem;margin-bottom:20px">
      <strong>Order ID:</strong> #${orderId}
    </p>
    <table style="width:100%;border-collapse:collapse;font-size:0.9rem">
      <thead>
        <tr style="color:#8a7060;font-size:0.8rem;text-transform:uppercase">
          <th style="text-align:left;padding-bottom:8px">Item</th>
          <th style="text-align:center;padding-bottom:8px">Qty</th>
          <th style="text-align:right;padding-bottom:8px">Price</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr>
          <td colspan="2" style="padding-top:12px;font-weight:700">Total</td>
          <td style="padding-top:12px;font-weight:700;text-align:right;color:#c05c30">₹${total.toLocaleString()}</td>
        </tr>
      </tfoot>
    </table>
    <hr class="divider"/>
    <p>We'll send you another email once your order is shipped. For questions, reply to this email.</p>
    <a class="btn" href="${APP_URL}">Continue Shopping →</a>
  `;
  await send(to, `Order #${orderId} confirmed — ${SMTP_FROM_NAME}`, baseTemplate("Order Confirmed!", body));
}

export async function sendNotificationEmail(
  to: string,
  subject: string,
  message: string,
): Promise<void> {
  const body = `<p>${message}</p>`;
  await send(to, subject, baseTemplate(subject, body));
}

export async function sendOtpEmail(
  to: string,
  code: string,
  type: "verify" | "reset",
): Promise<void> {
  const isVerify = type === "verify";
  const title = isVerify ? "Verify your email" : "Reset your password";
  const heading = isVerify ? "Your verification code" : "Your password reset code";
  const desc = isVerify
    ? "Use the code below to verify your Engriva account. It expires in 10 minutes."
    : "Use the code below to reset your Engriva password. It expires in 10 minutes.";
  const body = `
    <h2>${heading}</h2>
    <p>${desc}</p>
    <div style="text-align:center">
      <div class="otp">${code}</div>
    </div>
    <hr class="divider"/>
    <p style="color:#8a7060;font-size:0.875rem;">If you didn't request this, you can safely ignore this email.</p>
  `;
  await send(to, `${title} — ${SMTP_FROM_NAME}`, baseTemplate(title, body));
}
