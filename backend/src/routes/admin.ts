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
  const [tenantCounts, orderCounts, channelCounts, planCounts, monthlyOrders] = await Promise.all([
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
  ]);
  res.json({
    data: {
      tenants: tenantCounts.rows[0] ?? { total: 0, active: 0, suspended: 0 },
      orders: orderCounts.rows[0] ?? { total: 0, this_month: 0 },
      connectedChannels: channelCounts.rows[0]?.connected ?? 0,
      plans: planCounts.rows,
      monthlyOrders: monthlyOrders.rows,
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
