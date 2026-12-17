import { Router } from "express";
import { createHash } from "node:crypto";
import { z } from "zod";
import { AppError } from "../errors.js";
import { sendContactEmail } from "../services/email.js";
import { getPlatformSettings } from "../services/platform-settings.js";

export const contactRouter = Router();
const schema = z.object({
  shop: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  channel: z.enum(["shopify", "tiktok", "walmart", "autre"]),
  message: z.string().trim().min(10).max(2000),
});
// Per-instance abuse protection. A shared edge rate limit is still needed for multiple replicas.
const attempts = new Map<string, { count: number; reset: number }>();
contactRouter.post("/", async (req, res) => {
  const data = schema.parse(req.body);
  const now = Date.now();
  for (const [key, value] of attempts) if (value.reset <= now) attempts.delete(key);
  // The web server forwards requests on behalf of visitors, so IP alone
  // would share a tiny quota across all customers.
  const key = createHash("sha256").update(data.email.toLowerCase()).digest("hex");
  const globalKey = "global";
  const global = attempts.get(globalKey) ?? { count: 0, reset: now + 600000 };
  if (global.count >= 100) throw new AppError(429, "Please try again later.", "RATE_LIMIT");
  if (!attempts.has(key) && attempts.size >= 10000) throw new AppError(429, "Please try again later.", "RATE_LIMIT");
  const entry = attempts.get(key) ?? { count: 0, reset: now + 600000 };
  if (entry.count >= 5) throw new AppError(429, "Please try again later.", "RATE_LIMIT");
  global.count++; attempts.set(globalKey, global);
  entry.count++; attempts.set(key, entry);
  const settings = await getPlatformSettings();
  try { await sendContactEmail(data, settings.supportEmail); }
  catch { throw new AppError(503, "Contact delivery is temporarily unavailable.", "CONTACT_UNAVAILABLE"); }
  res.status(202).json({ accepted: true });
});
