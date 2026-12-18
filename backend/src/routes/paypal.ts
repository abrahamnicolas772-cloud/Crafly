import { Router } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { env } from "../env.js";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { requireStaff } from "../middleware/auth.js";
import { getPlatformSettings } from "../services/platform-settings.js";

export const paypalRouter = Router();
const plans = ["starter", "pro", "scale"] as const;
const amounts = { starter: "14.99", pro: "39.99", scale: "119.99" };
type Plan = typeof plans[number];
function planId(plan: Plan, annual: boolean) {
  return env[`PAYPAL_PLAN_${plan.toUpperCase()}_${annual ? "ANNUAL" : "MONTHLY"}` as keyof typeof env] as string;
}
function ready() {
  return Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET && env.PAYPAL_WEBHOOK_ID &&
    plans.every(p => /^P-[A-Z0-9]+$/.test(planId(p, false))));
}
const origin = () => env.PAYPAL_MODE === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
async function token() {
  const response = await fetch(`${origin()}/v1/oauth2/token`, {
    method: "POST", headers: { Authorization: `Basic ${Buffer.from(`${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_CLIENT_SECRET}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=client_credentials", signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new AppError(502, "PayPal authentication failed.", "PAYPAL_AUTH");
  return String((await response.json() as { access_token: string }).access_token);
}
async function api(path: string, body?: unknown, requestId?: string) {
  const response = await fetch(`${origin()}${path}`, {
    method: body ? "POST" : "GET", headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json",
      ...(requestId ? { "PayPal-Request-Id": requestId } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new AppError(502, "PayPal request failed.", "PAYPAL_REQUEST");
  if (response.status === 204) return {};
  return await response.json() as Record<string, any>;
}
paypalRouter.post("/export-checkout", requireStaff, async (req, res) => {
  if (!["owner", "admin"].includes(req.auth!.role ?? "")) throw new AppError(403, "Owner required.", "FORBIDDEN");
  if (!env.PAYPAL_CLIENT_ID || !env.PAYPAL_CLIENT_SECRET) throw new AppError(503, "PayPal unavailable.", "PAYPAL_NOT_CONFIGURED");
  const base = env.APP_URL.replace(/\/$/, "");
  const order = await api("/v2/checkout/orders", {
    intent: "CAPTURE", purchase_units: [{ custom_id: req.auth!.tenantId, description: "CustomifyPro single export",
      amount: { currency_code: "USD", value: "2.99" } }],
    payment_source: { paypal: { experience_context: { return_url: `${base}/studio?paypal_export=1`, cancel_url: `${base}/studio`, user_action: "PAY_NOW" } } },
  }, randomUUID());
  const url = order.links?.find((l: any) => l.rel === "payer-action" || l.rel === "approve")?.href;
  let parsed: URL;
  try { parsed = new URL(url); } catch { throw new AppError(502, "Invalid PayPal URL.", "PAYPAL_RESPONSE"); }
  if (parsed.protocol !== "https:" || !["www.paypal.com", "www.sandbox.paypal.com"].includes(parsed.hostname))
    throw new AppError(502, "Invalid PayPal URL.", "PAYPAL_RESPONSE");
  res.json({ url, orderId: order.id });
});
paypalRouter.post("/export-capture", requireStaff, async (req, res) => {
  if (!["owner", "admin"].includes(req.auth!.role ?? "")) throw new AppError(403, "Owner required.", "FORBIDDEN");
  const { orderId } = z.object({ orderId: z.string().regex(/^[A-Z0-9]{10,40}$/) }).parse(req.body);
  const order = await api(`/v2/checkout/orders/${orderId}`);
  const unit = order.purchase_units?.[0];
  if (unit?.custom_id !== req.auth!.tenantId || unit?.amount?.currency_code !== "USD" || unit?.amount?.value !== "2.99" || order.intent !== "CAPTURE")
    throw new AppError(403, "Order mismatch.", "PAYPAL_ORDER");
  const captured = order.status === "COMPLETED" ? order : await api(`/v2/checkout/orders/${orderId}/capture`, {}, `export-${orderId}`);
  if (captured.status !== "COMPLETED" || captured.purchase_units?.[0]?.payments?.captures?.[0]?.status !== "COMPLETED")
    throw new AppError(402, "Payment not completed.", "PAYMENT_UNVERIFIED");
  await pool.query("INSERT INTO export_credits (tenant_id,checkout_id) VALUES ($1,$2) ON CONFLICT (checkout_id) DO NOTHING",
    [req.auth!.tenantId, `paypal:${orderId}`]);
  res.json({ ok: true });
});
paypalRouter.get("/status", requireStaff, async (req, res) => {
  const subscription = (await pool.query("SELECT plan,status FROM paypal_subscriptions WHERE tenant_id=$1", [req.auth!.tenantId])).rows[0];
  res.json({ configured: ready(), subscription: subscription ?? null });
});
paypalRouter.post("/checkout", requireStaff, async (req, res) => {
  if (!["owner", "admin"].includes(req.auth!.role ?? "")) throw new AppError(403, "Owner access required.", "FORBIDDEN");
  if (!ready()) throw new AppError(503, "PayPal is not configured.", "PAYPAL_NOT_CONFIGURED");
  const { plan, interval } = z.object({ plan: z.enum(plans), interval: z.enum(["monthly", "annual"]) }).parse(req.body);
  const id = planId(plan, interval === "annual");
  if (!/^P-[A-Z0-9]+$/.test(id)) throw new AppError(503, "PayPal plan unavailable.", "PAYPAL_PLAN");
  const details = await api(`/v1/billing/plans/${id}`);
  const cycle = details.billing_cycles?.find((c: any) => c.tenure_type === "REGULAR");
  const expected = interval === "annual" ? (Math.round(Number(amounts[plan]) * 100) * 12 / 100).toFixed(2) : amounts[plan];
  if (details.status !== "ACTIVE" || details.billing_cycles?.length !== 1 ||
    cycle?.pricing_scheme?.fixed_price?.currency_code !== "USD" || cycle?.pricing_scheme?.fixed_price?.value !== expected ||
    cycle?.frequency?.interval_unit !== (interval === "annual" ? "YEAR" : "MONTH") || cycle?.frequency?.interval_count !== 1)
    throw new AppError(503, "PayPal price does not match the published plan.", "PAYPAL_PRICE");
  const tenantId = req.auth!.tenantId;
  // Reserve the tenant while creating the remote subscription to prevent concurrent checkout.
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const tenant = (await client.query("SELECT status FROM tenants WHERE id=$1 FOR UPDATE", [tenantId])).rows[0];
    if (tenant?.status !== "active") throw new AppError(403, "Account unavailable.", "TENANT_UNAVAILABLE");
    const existing = (await client.query("SELECT status FROM paypal_subscriptions WHERE tenant_id=$1 UNION ALL SELECT status FROM tenant_subscriptions WHERE tenant_id=$1", [tenantId])).rows;
    if (existing.some(s => !["CANCELLED", "EXPIRED", "cancelled", "canceled", "incomplete_expired"].includes(s.status)))
      throw new AppError(409, "Manage the existing subscription first.", "SUBSCRIPTION_EXISTS");
    const base = env.APP_URL.replace(/\/$/, "");
    const subscription = await api("/v1/billing/subscriptions", {
      plan_id: id, custom_id: tenantId,
      application_context: { brand_name: "CustomifyPro", user_action: "SUBSCRIBE_NOW",
        return_url: `${base}/merchant/settings?billing=paypal-return`, cancel_url: `${base}/checkout?plan=${plan}` },
    }, randomUUID());
    const url = subscription.links?.find((l: any) => l.rel === "approve")?.href;
    const host = new URL(url).hostname;
    if (!/^I-[A-Z0-9]+$/.test(subscription.id) || !["www.paypal.com", "www.sandbox.paypal.com"].includes(host) || !url.startsWith("https://"))
      throw new AppError(502, "Invalid PayPal approval link.", "PAYPAL_RESPONSE");
    await client.query(`INSERT INTO paypal_subscriptions (tenant_id,subscription_id,plan,status) VALUES ($1,$2,$3,'APPROVAL_PENDING')
      ON CONFLICT (tenant_id) DO UPDATE SET subscription_id=EXCLUDED.subscription_id,plan=EXCLUDED.plan,status=EXCLUDED.status,updated_at=now()`,
      [tenantId, subscription.id, plan]);
    await client.query("COMMIT");
    res.json({ url });
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
});

paypalRouter.post("/cancel", requireStaff, async (req, res) => {
  if (!["owner", "admin"].includes(req.auth!.role ?? "")) throw new AppError(403, "Owner access required.", "FORBIDDEN");
  const row = (await pool.query("SELECT subscription_id FROM paypal_subscriptions WHERE tenant_id=$1", [req.auth!.tenantId])).rows[0];
  if (!row || !/^I-[A-Z0-9]+$/.test(row.subscription_id)) throw new AppError(404, "Subscription not found.", "NOT_FOUND");
  await api(`/v1/billing/subscriptions/${row.subscription_id}/cancel`, { reason: "Cancelled by account owner" });
  res.json({ ok: true });
});

export async function paypalWebhook(req: import("express").Request, res: import("express").Response) {
  if (!ready()) throw new AppError(503, "PayPal is not configured.", "PAYPAL_NOT_CONFIGURED");
  const headers = ["paypal-auth-algo", "paypal-cert-url", "paypal-transmission-id", "paypal-transmission-sig", "paypal-transmission-time"];
  if (headers.some(h => !req.header(h))) throw new AppError(400, "Missing PayPal signature.", "PAYPAL_SIGNATURE");
  const verification = await api("/v1/notifications/verify-webhook-signature", {
    auth_algo: req.header(headers[0]), cert_url: req.header(headers[1]), transmission_id: req.header(headers[2]),
    transmission_sig: req.header(headers[3]), transmission_time: req.header(headers[4]),
    webhook_id: env.PAYPAL_WEBHOOK_ID, webhook_event: req.body,
  });
  if (verification.verification_status !== "SUCCESS") throw new AppError(400, "Invalid PayPal signature.", "PAYPAL_SIGNATURE");
  const event = z.object({ id: z.string(), event_type: z.string(), resource: z.object({ id: z.string() }) }).parse(req.body);
  if (!event.event_type.startsWith("BILLING.SUBSCRIPTION.") || !/^I-[A-Z0-9]+$/.test(event.resource.id)) { res.json({ received: true }); return; }
  const sub = await api(`/v1/billing/subscriptions/${event.resource.id}`);
  const settings = await getPlatformSettings();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const claim = await client.query("INSERT INTO paypal_webhook_events (id) VALUES ($1) ON CONFLICT DO NOTHING RETURNING id", [event.id]);
    if (claim.rowCount) {
      const row = (await client.query("SELECT * FROM paypal_subscriptions WHERE subscription_id=$1 FOR UPDATE", [event.resource.id])).rows[0];
      if (row && sub.custom_id === row.tenant_id && [planId(row.plan, false), planId(row.plan, true)].includes(sub.plan_id)) {
        await client.query("UPDATE paypal_subscriptions SET status=$1,updated_at=now() WHERE tenant_id=$2", [sub.status, row.tenant_id]);
        if (sub.status === "ACTIVE") {
          const quota = settings.plans.find(p => p.id === row.plan)!.orderQuota;
          await client.query("UPDATE tenants SET plan=$1,monthly_order_quota=$2 WHERE id=$3", [row.plan, row.plan === "scale" && !quota ? null : quota, row.tenant_id]);
        } else if (["CANCELLED", "EXPIRED", "SUSPENDED"].includes(sub.status)) {
          await client.query("UPDATE tenants SET plan='starter',monthly_order_quota=$1 WHERE id=$2",
            [settings.plans.find(p => p.id === "starter")!.orderQuota, row.tenant_id]);
        }
      }
    }
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
  res.json({ received: true });
}
