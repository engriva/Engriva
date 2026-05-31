import { Router } from "express";
import {
  verifyEmailConnection,
  sendWelcomeEmail,
  sendPasswordResetNotificationEmail,
  sendOrderConfirmationEmail,
  sendNotificationEmail,
} from "../services/email";

const router = Router();

router.get("/email/health", async (req, res) => {
  const ok = await verifyEmailConnection();
  res.json({
    configured: ok,
    message: ok
      ? "SMTP connection verified"
      : "SMTP not configured — set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM",
  });
});

router.post("/email/send", async (req, res) => {
  const { type, to, ...rest } = req.body as {
    type: "welcome" | "password_reset_notification" | "order_confirmation" | "notification";
    to: string;
    name?: string;
    orderId?: string;
    items?: { name: string; qty: number; price: number }[];
    total?: number;
    subject?: string;
    message?: string;
  };

  if (!to || !type) {
    res.status(400).json({ error: "to and type are required" });
    return;
  }

  try {
    switch (type) {
      case "welcome":
        await sendWelcomeEmail(to, rest.name);
        break;
      case "password_reset_notification":
        await sendPasswordResetNotificationEmail(to);
        break;
      case "order_confirmation":
        if (!rest.orderId || !rest.items || rest.total === undefined) {
          res.status(400).json({ error: "orderId, items, and total are required for order_confirmation" });
          return;
        }
        await sendOrderConfirmationEmail(to, rest.orderId, rest.items, rest.total);
        break;
      case "notification":
        if (!rest.subject || !rest.message) {
          res.status(400).json({ error: "subject and message are required for notification" });
          return;
        }
        await sendNotificationEmail(to, rest.subject, rest.message);
        break;
      default:
        res.status(400).json({ error: "Unknown email type" });
        return;
    }
    res.json({ success: true, message: `Email '${type}' queued for ${to}` });
  } catch (err) {
    req.log.error({ err }, "Failed to send email");
    res.status(500).json({ error: "Failed to send email" });
  }
});

export default router;
