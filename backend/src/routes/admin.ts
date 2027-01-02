import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { routeParam } from "../http.js";
import { requireAdmin } from "../middleware/auth.js";
import { getPlatformSettings, platformSettingsSchema, savePlatformSettings } from "../services/platform-settings.js";

export const adminRouter = Router();
adminRouter.use(requireAdmin);

const TenantStatus = z.enum(["active", "suspended"]);

adminRouter.get("/settings", async (_req, res) => {
  res.json({ data: await getPlatformSettings() });
});

adminRouter.put("/settings", async (req, res) => {
  const settings = platformSettingsSchema.parse(req.body);
  res.json({ data: await savePlatformSettings(settings) });
});

adminRouter.get("/overview", async (_req, res) => {
  const [tenantCounts, orderCounts, channelCounts, planCounts, monthlyOrders, revenue, recentPayments] = await Promise.all([
    pool.query(`SELECT count(*)::int AS total,
                       count(*) FILTER (WHERE status = 'active')::int AS active,
                       count(*) FILTER (WHERE status = 'suspended')::int AS suspended
                FROM tenants`),
    pool.query(`SELECT count(*)::int AS total,
                       count(*) FILTER (WHERE placed_at >= date_trunc('month', now()))::int AS this_month
                FROM orders`),
    pool.query(`SELECT count(*)::int AS connected FROM channel_connections WHERE status = 'connected'`),
    pool.query(`SELECT plan, count(*)::int AS count FROM tenants GROUP BY plan ORDER BY plan`),
    pool.query(`SELECT date_trunc('month', placed_at)::date AS month, count(*)::int AS orders
                FROM orders
                WHERE placed_at >= date_trunc('month', now()) - interval '11 months'
                GROUP BY date_trunc('month', placed_at)
                ORDER BY month`),
    pool.query(`SELECT COALESCE(sum(amount_total) FILTER (WHERE currency='usd'),0)::text AS total_usd_cents,
                       COALESCE(sum(amount_total) FILTER (WHERE currency='usd' AND paid_at >= date_trunc('month', now())),0)::text AS month_usd_cents,
                       count(*)::int AS payment_count
                FROM stripe_payments`),
    pool.query(`SELECT p.id, p.payment_type, p.amount_total, p.currency, p.paid_at, t.name AS merchant_name
                FROM stripe_payments p JOIN tenants t ON t.id=p.tenant_id
                ORDER BY p.paid_at DESC LIMIT 8`),
  ]);
  res.json({
    data: {
      tenants: tenantCounts.rows[0] ?? { total: 0, active: 0, suspended: 0 },
      orders: orderCounts.rows[0] ?? { total: 0, this_month: 0 },
      connectedChannels: channelCounts.rows[0]?.connected ?? 0,
      plans: planCounts.rows,
      monthlyOrders: monthlyOrders.rows,
      revenue: {
        totalUsdCents: Number(revenue.rows[0]?.total_usd_cents ?? 0),
        monthUsdCents: Number(revenue.rows[0]?.month_usd_cents ?? 0),
        paymentCount: Number(revenue.rows[0]?.payment_count ?? 0),
      },
      recentPayments: recentPayments.rows,
    },
  });
});

adminRouter.get("/tenants", async (_req, res) => {
  const result = await pool.query(
    `SELECT t.id, t.name, t.slug, t.plan, t.status, t.monthly_order_quota, t.created_at,
            (SELECT u.email FROM users u WHERE u.tenant_id = t.id ORDER BY u.created_at ASC LIMIT 1) AS owner_email,
            (SELECT count(*)::int FROM orders o WHERE o.tenant_id = t.id) AS orders_processed,
            (SELECT count(*)::int FROM channel_connections c WHERE c.tenant_id = t.id AND c.status = 'connected') AS connected_channels
     FROM tenants t
     ORDER BY t.created_at DESC
     LIMIT 200`,
  );
  res.json({ data: result.rows });
});

adminRouter.get("/tenants/:id", async (req, res) => {
  const id = routeParam(req.params.id);
  const [tenantResult, usersResult, channelsResult] = await Promise.all([
    pool.query(
      `SELECT t.id, t.name, t.slug, t.plan, t.status, t.monthly_order_quota, t.created_at,
              (SELECT u.email FROM users u WHERE u.tenant_id = t.id ORDER BY u.created_at ASC LIMIT 1) AS owner_email,
              (SELECT count(*)::int FROM orders o WHERE o.tenant_id = t.id) AS orders_processed,
              (SELECT count(*)::int FROM channel_connections c WHERE c.tenant_id = t.id AND c.status = 'connected') AS connected_channels
       FROM tenants t WHERE t.id = $1 LIMIT 1`,
      [id],
    ),
    pool.query(`SELECT email, role, created_at FROM users WHERE tenant_id = $1 ORDER BY created_at ASC`, [id]),
    pool.query(`SELECT channel, status, connected_at, last_synced_at FROM channel_connections WHERE tenant_id = $1 ORDER BY channel`, [id]),
  ]);
  const tenant = tenantResult.rows[0];
  if (!tenant) throw new AppError(404, "Boutique introuvable", "NOT_FOUND");
  res.json({ data: { ...tenant, users: usersResult.rows, channels: channelsResult.rows } });
});

adminRouter.patch("/tenants/:id/status", async (req, res) => {
  const id = routeParam(req.params.id);
  const body = z.object({ status: TenantStatus }).parse(req.body);
  const result = await pool.query(
    `UPDATE tenants SET status = $1 WHERE id = $2 RETURNING id, status`,
    [body.status, id],
  );
  if (!result.rowCount) throw new AppError(404, "Boutique introuvable", "NOT_FOUND");
  res.json({ data: result.rows[0] });
});

adminRouter.patch("/tenants/:id/plan", async (req, res) => {
  const id = routeParam(req.params.id);
  const { plan } = z.object({ plan: z.enum(["starter", "pro", "scale"]) }).parse(req.body);
  const settings = await getPlatformSettings();
  const quota = settings.plans.find((item) => item.id === plan)!.orderQuota;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const tenant = await client.query(`SELECT id FROM tenants WHERE id=$1 FOR UPDATE`, [id]);
    if (!tenant.rowCount) throw new AppError(404, "Boutique introuvable", "NOT_FOUND");
    const channels = await client.query(`SELECT channel FROM channel_connections WHERE tenant_id=$1 AND status IN ('connected','pending')`, [id]);
    if ((plan === "starter" && channels.rows.some((row) => row.channel !== "shopify")) || (plan === "pro" && channels.rowCount > 1))
      throw new AppError(409, "Déconnectez les canaux incompatibles avant de changer de plan.", "PLAN_CHANNEL_CONFLICT");
    const result = await client.query(`UPDATE tenants SET plan=$1, monthly_order_quota=$2 WHERE id=$3 RETURNING id, plan, monthly_order_quota`,
      [plan, plan === "scale" && quota === 0 ? null : quota, id]);
    await client.query("COMMIT");
    res.json({ data: result.rows[0] });
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
});
