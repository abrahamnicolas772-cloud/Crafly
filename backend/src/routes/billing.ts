import { Router, raw } from "express";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "../env.js";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { requireStaff } from "../middleware/auth.js";
import { getPlatformSettings } from "../services/platform-settings.js";
import { randomUUID } from "node:crypto";

export const billingRouter = Router();
const plans = ["starter", "pro", "scale"] as const;
type Plan = typeof plans[number];
type Interval = "monthly" | "annual";
function priceFor(plan: Plan, interval: Interval) {
  return env[`STRIPE_PRICE_${plan.toUpperCase()}_${interval.toUpperCase()}` as keyof typeof env] as string;
}
function configured() { return Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET && plans.every((p) => /^price_[A-Za-z0-9]+$/.test(priceFor(p, "monthly")))); }
async function stripe(path: string, form?: URLSearchParams) {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: form ? "POST" : "GET", headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      ...(form ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    ...(form ? { body: form } : {}), signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new AppError(502, "Stripe request failed. Please contact support.", "STRIPE_REQUEST_FAILED");
  return await response.json() as Record<string, any>;
}
function assertConfigured() {
  if (!configured()) throw new AppError(503, "Stripe billing is not configured.", "BILLING_NOT_CONFIGURED");
}
function requireOwner(role?: string) {
  if (role !== "owner" && role !== "admin") throw new AppError(403, "Owner access required.", "FORBIDDEN");
}
billingRouter.post("/export-checkout", requireStaff, async (req, res) => {
  requireOwner(req.auth!.role);
  if (!env.STRIPE_SECRET_KEY) throw new AppError(503, "Stripe is not configured.", "BILLING_NOT_CONFIGURED");
  const session = await stripe("checkout/sessions", new URLSearchParams({
    mode: "payment", "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": "299",
    "line_items[0][price_data][product_data][name]": "CustomifyPro single export",
    "line_items[0][quantity]": "1", "metadata[tenant_id]": req.auth!.tenantId,
    "metadata[purpose]": "single_export", "metadata[nonce]": randomUUID(),
    success_url: `${env.APP_URL.replace(/\/$/, "")}/studio?export_session={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.APP_URL.replace(/\/$/, "")}/studio`,
  }));
  if (typeof session.url !== "string" || !session.url.startsWith("https://checkout.stripe.com/"))
    throw new AppError(502, "Invalid checkout URL.", "STRIPE_RESPONSE");
  res.json({ url: session.url });
});
billingRouter.post("/export-redeem", requireStaff, async (req, res) => {
  requireOwner(req.auth!.role);
  const { sessionId } = z.object({ sessionId: z.string().regex(/^cs_(test_|live_)?[A-Za-z0-9]+$/) }).parse(req.body);
  const session = await stripe(`checkout/sessions/${sessionId}`);
  if (session.payment_status !== "paid" || session.mode !== "payment" || session.amount_total !== 299 ||
    session.currency !== "usd" || session.metadata?.purpose !== "single_export" ||
    session.metadata?.tenant_id !== req.auth!.tenantId)
    throw new AppError(403, "Payment not confirmed.", "PAYMENT_UNVERIFIED");
  await pool.query("INSERT INTO export_credits (tenant_id,checkout_id) VALUES ($1,$2) ON CONFLICT (checkout_id) DO NOTHING",
    [req.auth!.tenantId, sessionId]);
  res.json({ ok: true });
});
billingRouter.get("/access", requireStaff, async (req, res) => {
  const result = await pool.query(
    `SELECT 1 FROM tenant_subscriptions WHERE tenant_id=$1 AND status IN ('active','trialing')
     UNION ALL SELECT 1 FROM paypal_subscriptions WHERE tenant_id=$1 AND status='ACTIVE' LIMIT 1`,
    [req.auth!.tenantId],
  );
  const credit = await pool.query("SELECT 1 FROM export_credits WHERE tenant_id=$1 AND used_at IS NULL LIMIT 1", [req.auth!.tenantId]);
  const trial = await pool.query("SELECT 1 FROM studio_trials WHERE tenant_id=$1 AND used_at IS NULL", [req.auth!.tenantId]);
  res.json({ allowed: req.auth!.role === "admin" || Boolean(result.rows.length), credit: Boolean(credit.rows.length), trial: Boolean(trial.rows.length) });
});
billingRouter.get("/status", requireStaff, async (req, res) => {
  const row = (await pool.query(`SELECT plan, status FROM tenant_subscriptions WHERE tenant_id=$1`, [req.auth!.tenantId])).rows[0];
  res.json({ configured: configured(), subscription: row ?? null });
});
billingRouter.post("/checkout", requireStaff, async (req, res) => {
  requireOwner(req.auth!.role); assertConfigured();
  const { plan, interval } = z.object({ plan: z.enum(plans), interval: z.enum(["monthly", "annual"]) }).parse(req.body);
  const price = priceFor(plan, interval);
  if (!price) throw new AppError(503, "This billing interval is not configured.", "PRICE_NOT_CONFIGURED");
  if (!/^price_[A-Za-z0-9]+$/.test(price)) throw new AppError(503, "Invalid Stripe price configuration.", "PRICE_NOT_CONFIGURED");
  const priceDetails = await stripe(`prices/${price}`);
  const expectedAmount = { starter: 1499, pro: 3999, scale: 11999 }[plan] * (interval === "annual" ? 12 : 1);
  if (!priceDetails.active || priceDetails.currency !== "usd" || priceDetails.unit_amount !== expectedAmount ||
    priceDetails.recurring?.interval !== (interval === "annual" ? "year" : "month") || priceDetails.recurring?.interval_count !== 1)
    throw new AppError(503, "Stripe price does not match the published plan.", "PRICE_MISMATCH");
  const tenant = (await pool.query(`SELECT t.status, u.email, s.stripe_customer_id, s.stripe_subscription_id, s.status AS subscription_status
    FROM tenants t JOIN users u ON u.tenant_id=t.id AND u.id=$2
    LEFT JOIN tenant_subscriptions s ON s.tenant_id=t.id WHERE t.id=$1`, [req.auth!.tenantId, req.auth!.userId])).rows[0];
  if (!tenant || tenant.status !== "active") throw new AppError(403, "Account unavailable.", "TENANT_UNAVAILABLE");
  const paypal = (await pool.query("SELECT status FROM paypal_subscriptions WHERE tenant_id=$1", [req.auth!.tenantId])).rows[0];
  if (paypal && !["CANCELLED", "EXPIRED"].includes(paypal.status))
    throw new AppError(409, "Manage the existing PayPal subscription first.", "SUBSCRIPTION_EXISTS");
  if (tenant.stripe_subscription_id && !["canceled", "incomplete_expired"].includes(tenant.subscription_status))
    throw new AppError(409, "Manage your existing subscription in the billing portal.", "SUBSCRIPTION_EXISTS");
  const form = new URLSearchParams({ mode: "subscription", "line_items[0][price]": price, "line_items[0][quantity]": "1",
    success_url: `${env.APP_URL.replace(/\/$/, "")}/merchant/settings?billing=success`,
    cancel_url: `${env.APP_URL.replace(/\/$/, "")}/checkout?plan=${plan}`,
    client_reference_id: req.auth!.tenantId, "subscription_data[metadata][tenant_id]": req.auth!.tenantId,
    "subscription_data[metadata][plan]": plan, "metadata[tenant_id]": req.auth!.tenantId });
  if (tenant.stripe_customer_id) form.set("customer", tenant.stripe_customer_id); else form.set("customer_email", tenant.email);
  const session = await stripe("checkout/sessions", form);
  if (typeof session.url !== "string" || !session.url.startsWith("https://checkout.stripe.com/")) throw new AppError(502, "Invalid checkout URL.", "STRIPE_RESPONSE");
  res.json({ url: session.url });
});
billingRouter.post("/portal", requireStaff, async (req, res) => {
  requireOwner(req.auth!.role); assertConfigured();
  const row = (await pool.query(`SELECT stripe_customer_id FROM tenant_subscriptions WHERE tenant_id=$1`, [req.auth!.tenantId])).rows[0];
  if (!row) throw new AppError(404, "No subscription found.", "NOT_FOUND");
  const session = await stripe("billing_portal/sessions", new URLSearchParams({ customer: row.stripe_customer_id,
    return_url: `${env.APP_URL.replace(/\/$/, "")}/merchant/settings` }));
  if (typeof session.url !== "string" || !session.url.startsWith("https://billing.stripe.com/")) throw new AppError(502, "Invalid portal URL.", "STRIPE_RESPONSE");
  res.json({ url: session.url });
});

export const stripeWebhook = [raw({ type: "application/json", limit: "1mb" }), async (req: import("express").Request, res: import("express").Response) => {
  if (!env.STRIPE_WEBHOOK_SECRET || !env.STRIPE_SECRET_KEY) throw new AppError(503, "Stripe is not configured.", "BILLING_NOT_CONFIGURED");
  const signature = req.header("stripe-signature") ?? "";
  const parts = signature.split(",").map((part) => part.split("="));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  if (!Buffer.isBuffer(req.body) || !timestamp || !/^\d+$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300)
    throw new AppError(400, "Invalid Stripe signature.", "INVALID_SIGNATURE");
  const expected = createHmac("sha256", env.STRIPE_WEBHOOK_SECRET).update(`${timestamp}.`).update(req.body).digest();
  const valid = parts.filter(([key, value]) => key === "v1" && /^[a-f0-9]{64}$/i.test(value ?? ""))
    .some(([, value]) => timingSafeEqual(expected, Buffer.from(value, "hex")));
  if (!valid) throw new AppError(400, "Invalid Stripe signature.", "INVALID_SIGNATURE");
  const event = JSON.parse(req.body.toString()) as { id: string; type: string; created?: number; data: { object: Record<string, any> } };
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    if (session.metadata?.purpose === "single_export" && session.payment_status === "paid" &&
      session.mode === "payment" && session.amount_total === 299 && session.currency === "usd" &&
      z.string().uuid().safeParse(session.metadata?.tenant_id).success &&
      typeof session.id === "string" && /^cs_(test_|live_)?[A-Za-z0-9]+$/.test(session.id)) {
      await pool.query("INSERT INTO export_credits (tenant_id,checkout_id) VALUES ($1,$2) ON CONFLICT (checkout_id) DO NOTHING",
        [session.metadata.tenant_id, session.id]);
      await pool.query(`INSERT INTO stripe_payments (tenant_id,stripe_event_id,stripe_object_id,payment_type,amount_total,currency,paid_at)
        VALUES ($1,$2,$3,'single_export',$4,$5,$6) ON CONFLICT (stripe_event_id) DO NOTHING`,
        [session.metadata.tenant_id, event.id, session.id, session.amount_total, session.currency,
          new Date((event.created ?? Math.floor(Date.now() / 1000)) * 1000).toISOString()]);
    }
    res.json({ received: true }); return;
  }
  if (event.type === "invoice.paid") {
    const invoice = event.data.object;
    const subscriptionId = typeof invoice.subscription === "string" ? invoice.subscription
      : typeof invoice.parent?.subscription_details?.subscription === "string" ? invoice.parent.subscription_details.subscription : null;
    const customerId = typeof invoice.customer === "string" ? invoice.customer : null;
    let tenant = subscriptionId
      ? (await pool.query("SELECT tenant_id FROM tenant_subscriptions WHERE stripe_subscription_id=$1 LIMIT 1", [subscriptionId])).rows[0]
      : null;
    if (!tenant && customerId)
      tenant = (await pool.query("SELECT tenant_id FROM tenant_subscriptions WHERE stripe_customer_id=$1 LIMIT 1", [customerId])).rows[0];
    // Stripe can deliver invoice.paid before the subscription-created webhook. Use the
    // subscription metadata as a fallback so that the first payment is not missed.
    if (!tenant && subscriptionId) {
      const subscription = await stripe(`subscriptions/${subscriptionId}`);
      const tenantId = subscription.metadata?.tenant_id;
      if (z.string().uuid().safeParse(tenantId).success) tenant = { tenant_id: tenantId };
    }
    if (tenant && typeof invoice.id === "string" && Number.isSafeInteger(invoice.amount_paid) && invoice.amount_paid > 0 &&
      typeof invoice.currency === "string" && /^[a-z]{3}$/.test(invoice.currency)) {
      await pool.query(`INSERT INTO stripe_payments (tenant_id,stripe_event_id,stripe_object_id,payment_type,amount_total,currency,paid_at)
        VALUES ($1,$2,$3,'subscription',$4,$5,$6) ON CONFLICT (stripe_event_id) DO NOTHING`,
        [tenant.tenant_id, event.id, invoice.id, invoice.amount_paid, invoice.currency,
          new Date((event.created ?? Math.floor(Date.now() / 1000)) * 1000).toISOString()]);
    }
    res.json({ received: true }); return;
  }
  if (!event.id || !["customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"].includes(event.type)) {
    res.json({ received: true }); return;
  }
  const id = event.data.object.id;
  if (typeof id !== "string" || !/^sub_[A-Za-z0-9]+$/.test(id)) throw new AppError(400, "Invalid subscription.", "INVALID_EVENT");
  const subscription = await stripe(`subscriptions/${id}`);
  const tenantId = subscription.metadata?.tenant_id;
  const price = subscription.items?.data?.[0]?.price?.id;
  const plan = plans.find((p) => [priceFor(p, "monthly"), priceFor(p, "annual")].filter(Boolean).includes(price));
  if (!z.string().uuid().safeParse(tenantId).success || !plan || typeof subscription.customer !== "string")
    throw new AppError(400, "Unrecognized subscription.", "INVALID_EVENT");
  const settings = await getPlatformSettings();
  const quota = settings.plans.find((p) => p.id === plan)!.orderQuota;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const claim = await client.query(`INSERT INTO stripe_webhook_events (id) VALUES ($1) ON CONFLICT DO NOTHING RETURNING id`, [event.id]);
    if (!claim.rowCount) { await client.query("COMMIT"); res.json({ received: true }); return; }
    const tenant = await client.query(`SELECT id FROM tenants WHERE id=$1 FOR UPDATE`, [tenantId]);
    if (!tenant.rowCount) throw new AppError(404, "Unknown tenant.", "NOT_FOUND");
    const existing = (await client.query(`SELECT stripe_subscription_id FROM tenant_subscriptions WHERE tenant_id=$1`, [tenantId])).rows[0];
    if (existing && existing.stripe_subscription_id !== id && !["active", "trialing"].includes(subscription.status)) {
      await client.query("COMMIT"); res.json({ received: true }); return;
    }
    await client.query(`INSERT INTO tenant_subscriptions (tenant_id,stripe_customer_id,stripe_subscription_id,plan,status)
      VALUES ($1,$2,$3,$4,$5) ON CONFLICT (tenant_id) DO UPDATE SET stripe_customer_id=EXCLUDED.stripe_customer_id,
      stripe_subscription_id=EXCLUDED.stripe_subscription_id,plan=EXCLUDED.plan,status=EXCLUDED.status,updated_at=now()`,
      [tenantId, subscription.customer, id, plan, subscription.status]);
    if (["active", "trialing"].includes(subscription.status)) {
      await client.query(`UPDATE tenants SET plan=$1, monthly_order_quota=$2 WHERE id=$3`, [plan, plan === "scale" && quota === 0 ? null : quota, tenantId]);
    } else if (["canceled", "unpaid", "incomplete_expired"].includes(subscription.status)) {
      const starterQuota = settings.plans.find((p) => p.id === "starter")!.orderQuota;
      await client.query(`UPDATE tenants SET plan='starter', monthly_order_quota=$1 WHERE id=$2`, [starterQuota, tenantId]);
    }
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
  res.json({ received: true });
}];
