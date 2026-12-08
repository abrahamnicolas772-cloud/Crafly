import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { routeParam } from "../http.js";
import { requireStaff } from "../middleware/auth.js";

export const ordersRouter = Router();
ordersRouter.use(requireStaff);

ordersRouter.get("/", async (req, res) => {
  const status = z.enum(["received", "customizing", "ready", "sent_to_workshop", "fulfilled", "error"]).nullable().parse(
    typeof req.query.status === "string" ? req.query.status : null,
  );
  const result = await pool.query(
    `SELECT o.id, o.platform, o.external_order_id, o.status, o.marketplace_status, o.customer_email,
            o.line_items, o.placed_at, o.created_at,
            COALESCE(
              (SELECT json_agg(json_build_object(
                'id', c.id,
                'product_id', c.product_id,
                'product_title', c.product_title,
                'customer_text', c.customer_text,
                'font', c.font,
                'extra', c.extra,
                'status', c.status
              ) ORDER BY c.created_at) FROM customizations c WHERE c.order_id = o.id),
              '[]'
            ) AS customizations
     FROM orders o
     WHERE o.tenant_id = $1
       AND ($2::text IS NULL OR o.status = $2)
     ORDER BY o.created_at DESC
     LIMIT 100`,
    [req.auth!.tenantId, status],
  );
  res.json({ data: result.rows });
});

ordersRouter.get("/summary", async (req, res) => {
  const tenantId = req.auth!.tenantId;
  const [tenantResult, countsResult, channelsResult, latestResult] = await Promise.all([
    pool.query(`SELECT monthly_order_quota FROM tenants WHERE id = $1`, [tenantId]),
    pool.query(
      `SELECT
         count(*)::int AS total_orders,
         count(*) FILTER (WHERE placed_at >= date_trunc('month', now()))::int AS orders_this_month,
         count(*) FILTER (WHERE status = 'received')::int AS received,
         count(*) FILTER (WHERE status = 'customizing')::int AS customizing,
         count(*) FILTER (WHERE status = 'ready')::int AS ready,
         count(*) FILTER (WHERE status = 'sent_to_workshop')::int AS sent_to_workshop,
         count(*) FILTER (WHERE status = 'fulfilled')::int AS fulfilled,
         count(*) FILTER (WHERE status = 'error')::int AS error
       FROM orders WHERE tenant_id = $1`,
      [tenantId],
    ),
    pool.query(
      `SELECT platform, count(*)::int AS count FROM orders
       WHERE tenant_id = $1 AND placed_at >= date_trunc('month', now())
       GROUP BY platform`,
      [tenantId],
    ),
    pool.query(
      `SELECT id, platform, external_order_id, status, marketplace_status, customer_email,
              line_items, placed_at, created_at
       FROM orders WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 5`,
      [tenantId],
    ),
  ]);
  const counts = countsResult.rows[0] ?? {};
  const channels = Object.fromEntries(channelsResult.rows.map((row) => [row.platform, row.count]));
  res.json({ data: {
    totalOrders: counts.total_orders ?? 0,
    ordersThisMonth: counts.orders_this_month ?? 0,
    ordersQuota: tenantResult.rows[0]?.monthly_order_quota ?? null,
    statusCounts: {
      received: counts.received ?? 0,
      customizing: counts.customizing ?? 0,
      ready: counts.ready ?? 0,
      sent_to_workshop: counts.sent_to_workshop ?? 0,
      fulfilled: counts.fulfilled ?? 0,
      error: counts.error ?? 0,
    },
    channels: { shopify: channels.shopify ?? 0, tiktok: channels.tiktok ?? 0, walmart: channels.walmart ?? 0 },
    latestOrders: latestResult.rows,
  } });
});

ordersRouter.get("/:id", async (req, res) => {
  const result = await pool.query(
    `SELECT o.id, o.platform, o.external_order_id, o.status, o.marketplace_status, o.customer_email,
            o.line_items, o.placed_at, o.created_at,
            COALESCE(
              (SELECT json_agg(json_build_object(
                'id', c.id,
                'product_id', c.product_id,
                'product_title', c.product_title,
                'customer_text', c.customer_text,
                'font', c.font,
                'extra', c.extra,
                'status', c.status
              ) ORDER BY c.created_at) FROM customizations c WHERE c.order_id = o.id),
              '[]'
            ) AS customizations
     FROM orders o
     WHERE o.id = $1 AND o.tenant_id = $2`,
    [routeParam(req.params.id), req.auth!.tenantId],
  );
  if (!result.rows[0]) {
    throw new AppError(404, "Order not found", "NOT_FOUND");
  }
  res.json(result.rows[0]);
});

ordersRouter.patch("/:id/status", async (req, res) => {
  const body = z
    .object({
      status: z.enum(["received", "customizing", "ready", "sent_to_workshop", "fulfilled", "error"]),
    })
    .parse(req.body);
  const orderId = routeParam(req.params.id);
  const result = await pool.query(
    `UPDATE orders SET status = $1 WHERE id = $2 AND tenant_id = $3
       AND ($1 NOT IN ('ready', 'sent_to_workshop', 'fulfilled') OR NOT (
         (platform = 'tiktok' AND marketplace_status IN ('UNPAID', 'ON_HOLD', 'CANCELLED'))
         OR (platform = 'shopify' AND marketplace_status IN ('CANCELLED', 'PENDING', 'AUTHORIZED', 'EXPIRED', 'PARTIALLY_PAID', 'PARTIALLY_REFUNDED', 'REFUNDED', 'VOIDED'))
         OR (platform = 'walmart' AND marketplace_status IN ('CANCELLED', 'FRAUD_CANCEL', 'PO_LINE_AUTOCANCELLED'))
         OR (platform = 'manual' AND marketplace_status = 'PAYMENT_PENDING' AND $1 <> 'received')
       ))
     RETURNING id, status`,
    [body.status, orderId, req.auth!.tenantId],
  );
  if (!result.rowCount) {
    const order = await pool.query(
      `SELECT platform, marketplace_status FROM orders WHERE id = $1 AND tenant_id = $2`,
      [orderId, req.auth!.tenantId],
    );
    const marketplaceStatus = String(order.rows[0]?.marketplace_status ?? "").toUpperCase();
    const platform = String(order.rows[0]?.platform ?? "");
    const blocked = platform === "tiktok"
      ? ["UNPAID", "ON_HOLD", "CANCELLED"].includes(marketplaceStatus)
      : platform === "shopify"
        ? ["CANCELLED", "PENDING", "AUTHORIZED", "EXPIRED", "PARTIALLY_PAID", "PARTIALLY_REFUNDED", "REFUNDED", "VOIDED"].includes(marketplaceStatus)
        : platform === "walmart"
          ? ["CANCELLED", "FRAUD_CANCEL", "PO_LINE_AUTOCANCELLED"].includes(marketplaceStatus)
          : platform === "manual"
            ? marketplaceStatus === "PAYMENT_PENDING" && body.status !== "received"
          : false;
    if (order.rows[0] && blocked && ["ready", "sent_to_workshop", "fulfilled"].includes(body.status)) {
      throw new AppError(409, "Cette commande n’est pas réglée ou a été annulée/remboursée; la production est bloquée.", "MARKETPLACE_ORDER_NOT_FULFILLABLE");
    }
    throw new AppError(404, "Order not found", "NOT_FOUND");
  }
  res.json(result.rows[0]);
});
