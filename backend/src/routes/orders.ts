import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { routeParam } from "../http.js";
import { requireStaff } from "../middleware/auth.js";
import { syncShopifyFulfillment } from "../channels/shopify/fulfillment.js";
import { syncWalmartFulfillment } from "../channels/walmart/fulfillment.js";
import { listTikTokProviders, syncTikTokTracking } from "../channels/tiktok/fulfillment.js";

export const ordersRouter = Router();
ordersRouter.use(requireStaff);

ordersRouter.get("/", async (req, res) => {
  const status = z.enum(["received", "customizing", "ready", "sent_to_workshop", "fulfilled", "error"]).nullable().parse(
    typeof req.query.status === "string" ? req.query.status : null,
  );
  const result = await pool.query(
    `SELECT o.id, o.platform, o.external_order_id, o.status, o.marketplace_status, o.customer_email,
            o.line_items, o.placed_at, o.created_at, o.production_review, o.production_review_note, o.production_reviewed_at,
            o.workshop_operator, o.workshop_stage, o.shipping_carrier, o.shipping_tracking, o.shipped_at,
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
    channels: { shopify: channels.shopify ?? 0, tiktok: channels.tiktok ?? 0, walmart: channels.walmart ?? 0, etsy: channels.etsy ?? 0 },
    latestOrders: latestResult.rows,
  } });
});

ordersRouter.get("/:id", async (req, res) => {
  const result = await pool.query(
    `SELECT o.id, o.platform, o.external_order_id, o.status, o.marketplace_status, o.customer_email,
            o.line_items, o.placed_at, o.created_at, o.production_review, o.production_review_note, o.production_reviewed_at,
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

ordersRouter.get("/workshop/queue", async (req, res) => {
  const result = await pool.query(`SELECT o.id, o.external_order_id, o.platform, o.status, o.workshop_operator, o.workshop_stage,
    o.shipping_carrier, o.shipping_tracking, o.shipped_at, o.placed_at, o.line_items, u.email AS operator_email,
    f.state AS marketplace_sync_state
    FROM orders o LEFT JOIN users u ON u.id=o.workshop_operator AND u.tenant_id=o.tenant_id
    LEFT JOIN marketplace_fulfillment_attempts f ON f.order_id=o.id AND f.tenant_id=o.tenant_id
    WHERE o.tenant_id=$1 AND o.production_review='approved' AND (o.status IN ('ready','sent_to_workshop') OR (o.status='fulfilled' AND o.workshop_stage='shipped'))
    ORDER BY o.placed_at DESC LIMIT 200`, [req.auth!.tenantId]);
  const operators = await pool.query(`SELECT id, email FROM users WHERE tenant_id=$1 ORDER BY email`, [req.auth!.tenantId]);
  return res.json({ data: result.rows, operators: operators.rows });
});

ordersRouter.post("/:id/marketplace-fulfillment", async (req, res) => {
  const platform = (await pool.query(`SELECT platform FROM orders WHERE id=$1 AND tenant_id=$2`, [routeParam(req.params.id), req.auth!.tenantId])).rows[0]?.platform;
  if (platform !== "shopify" && platform !== "walmart") throw new AppError(409, "Canal non pris en charge.", "UNSUPPORTED_CHANNEL");
  const result = await (platform === "shopify" ? syncShopifyFulfillment : syncWalmartFulfillment)(req.auth!.tenantId, routeParam(req.params.id));
  res.json({ data: result });
});

ordersRouter.get("/:id/tiktok-providers", async (req, res) => {
  res.json({ data: await listTikTokProviders(req.auth!.tenantId, routeParam(req.params.id)) });
});
ordersRouter.post("/:id/tiktok-tracking", async (req, res) => {
  const { providerId } = z.object({ providerId: z.string().regex(/^\d+$/) }).parse(req.body);
  res.json({ data: await syncTikTokTracking(req.auth!.tenantId, routeParam(req.params.id), providerId) });
});

ordersRouter.get("/:id/workshop-history", async (req, res) => {
  const result = await pool.query(`SELECT e.details, e.created_at, u.email AS actor FROM workshop_events e
    LEFT JOIN users u ON u.id=e.user_id AND u.tenant_id=e.tenant_id
    WHERE e.order_id=$1 AND e.tenant_id=$2 ORDER BY e.created_at DESC LIMIT 100`, [routeParam(req.params.id), req.auth!.tenantId]);
  res.json({ data: result.rows });
});

ordersRouter.patch("/:id/workshop", async (req, res) => {
  const body = z.object({ operator: z.string().uuid().nullable(), stage: z.enum(["printing","inspection","packing","shipped"]),
    carrier: z.string().trim().max(100), tracking: z.string().trim().max(160) }).parse(req.body);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const order = await client.query(`SELECT id, workshop_stage FROM orders WHERE id=$1 AND tenant_id=$2 AND production_review='approved'
      AND status IN ('ready','sent_to_workshop') AND NOT (
        (platform='manual' AND COALESCE(marketplace_status,'')='PAYMENT_PENDING') OR
        (platform='tiktok' AND COALESCE(marketplace_status,'') IN ('UNPAID','ON_HOLD','CANCELLED')) OR
        (platform='shopify' AND COALESCE(marketplace_status,'') IN ('CANCELLED','PENDING','AUTHORIZED','EXPIRED','PARTIALLY_PAID','PARTIALLY_REFUNDED','REFUNDED','VOIDED')) OR
        (platform='walmart' AND COALESCE(marketplace_status,'') IN ('CANCELLED','FRAUD_CANCEL','PO_LINE_AUTOCANCELLED')))
      FOR UPDATE`, [routeParam(req.params.id), req.auth!.tenantId]);
    if (!order.rowCount) throw new AppError(409, "Commande non disponible en atelier.", "WORKSHOP_UNAVAILABLE");
    if (body.operator) {
      const operator = await client.query(`SELECT id FROM users WHERE id=$1 AND tenant_id=$2`, [body.operator, req.auth!.tenantId]);
      if (!operator.rowCount) throw new AppError(400, "Opérateur introuvable.", "INVALID_OPERATOR");
    }
    const stages = ["printing","inspection","packing","shipped"];
    if (stages.indexOf(body.stage) > stages.indexOf(order.rows[0].workshop_stage) + 1) throw new AppError(409, "Terminez les étapes précédentes.", "INVALID_STAGE");
    if (stages.indexOf(body.stage) < stages.indexOf(order.rows[0].workshop_stage)) throw new AppError(409, "Une étape terminée ne peut pas être annulée.", "INVALID_STAGE");
    if (!body.operator) throw new AppError(400, "Attribuez un opérateur.", "OPERATOR_REQUIRED");
    if (body.stage === "shipped" && (!body.carrier || !body.tracking)) throw new AppError(400, "Transporteur et suivi requis.", "TRACKING_REQUIRED");
    const updated = await client.query(`UPDATE orders SET workshop_operator=$1, workshop_stage=$2, shipping_carrier=$3, shipping_tracking=$4,
      shipped_at=CASE WHEN $2='shipped' THEN now() ELSE NULL END, status=CASE WHEN $2='shipped' THEN 'fulfilled' ELSE 'sent_to_workshop' END
      WHERE id=$5 AND tenant_id=$6 RETURNING id, status, workshop_operator, workshop_stage, shipping_carrier, shipping_tracking, shipped_at`,
      [body.operator, body.stage, body.carrier || null, body.tracking || null, order.rows[0].id, req.auth!.tenantId]);
    await client.query(`INSERT INTO workshop_events (tenant_id, order_id, user_id, details) VALUES ($1,$2,$3,$4::jsonb)`,
      [req.auth!.tenantId, order.rows[0].id, req.auth!.userId ?? null, JSON.stringify(body)]);
    await client.query("COMMIT");
    res.json({ data: updated.rows[0] });
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
});

ordersRouter.get("/:id/review", async (req, res) => {
  const result = await pool.query(`SELECT e.decision, e.note, e.created_at, u.email AS reviewer
    FROM production_review_events e LEFT JOIN users u ON u.id=e.user_id AND u.tenant_id=e.tenant_id
    WHERE e.order_id=$1 AND e.tenant_id=$2 ORDER BY e.created_at DESC LIMIT 100`, [routeParam(req.params.id), req.auth!.tenantId]);
  res.json({ data: result.rows });
});

ordersRouter.patch("/:id/production-file", async (req, res) => {
  const body = z.object({ customizationId: z.string().uuid(), previousId: z.string().uuid(), file: z.object({
    id: z.string().uuid(), side: z.enum(["front", "back", "sleeve", "sleeve-left", "sleeve-right", "neck-inner"]), name: z.string().max(160),
    width: z.number().int().positive(), height: z.number().int().positive(), dpi: z.number().positive(), warnings: z.array(z.string().max(300)).max(100),
  }) }).parse(req.body);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const order = await client.query(`SELECT id FROM orders WHERE id=$1 AND tenant_id=$2 AND status IN ('received','customizing','ready') FOR UPDATE`, [routeParam(req.params.id), req.auth!.tenantId]);
    if (!order.rowCount) throw new AppError(409, "Commande indisponible pour correction.", "REVIEW_UNAVAILABLE");
    const asset = await client.query(`SELECT id FROM assets WHERE id=$1 AND tenant_id=$2 AND kind='production' AND customization_id IS NULL`, [body.file.id, req.auth!.tenantId]);
    if (!asset.rowCount) throw new AppError(404, "Fichier introuvable.", "NOT_FOUND");
    const row = await client.query(`SELECT extra FROM customizations WHERE id=$1 AND order_id=$2 AND tenant_id=$3 FOR UPDATE`, [body.customizationId, order.rows[0].id, req.auth!.tenantId]);
    const files = row.rows[0]?.extra?.productionFiles;
    if (!Array.isArray(files) || !files.some((file: { id: string; side: string }) => file.id === body.previousId && file.side === body.file.side)) throw new AppError(404, "Fichier introuvable.", "NOT_FOUND");
    const next = files.map((file: { id: string }) => file.id === body.previousId ? body.file : file);
    await client.query(`UPDATE customizations SET extra=jsonb_set(extra, '{productionFiles}', $1::jsonb) WHERE id=$2 AND tenant_id=$3`, [JSON.stringify(next), body.customizationId, req.auth!.tenantId]);
    await client.query(`UPDATE assets SET customization_id=NULL WHERE id=$1 AND tenant_id=$2 AND customization_id=$3`, [body.previousId, req.auth!.tenantId, body.customizationId]);
    await client.query(`UPDATE assets SET customization_id=$1 WHERE id=$2 AND tenant_id=$3`, [body.customizationId, body.file.id, req.auth!.tenantId]);
    await client.query(`UPDATE orders SET production_review='pending', production_review_note=NULL, production_reviewed_at=NULL, production_reviewed_by=NULL, status='customizing' WHERE id=$1 AND tenant_id=$2`, [order.rows[0].id, req.auth!.tenantId]);
    await client.query(`INSERT INTO production_review_events (tenant_id, order_id, user_id, decision, note) VALUES ($1,$2,$3,'file_replaced',$4)`, [req.auth!.tenantId, order.rows[0].id, req.auth!.userId ?? null, body.file.name]);
    await client.query("COMMIT");
    res.json({ data: true });
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
});

ordersRouter.patch("/:id/review", async (req, res) => {
  const body = z.object({ decision: z.enum(["approved", "changes_requested"]), note: z.string().trim().max(1000).optional() }).parse(req.body);
  if (body.decision === "changes_requested" && !body.note) throw new AppError(400, "Précisez les corrections demandées.", "REVIEW_NOTE_REQUIRED");
  const id = routeParam(req.params.id);
  const result = await pool.query(
    `UPDATE orders SET production_review = $1, production_review_note = $2, production_reviewed_at = now(),
       production_reviewed_by = $3, status = CASE WHEN $1 = 'changes_requested' THEN 'customizing' ELSE 'ready' END
     WHERE id = $4 AND tenant_id = $5 AND status IN ('received','customizing','ready')
       AND ($1 <> 'approved' OR NOT (
         (platform='manual' AND COALESCE(marketplace_status,'')='PAYMENT_PENDING') OR
         (platform='tiktok' AND COALESCE(marketplace_status,'') IN ('UNPAID','ON_HOLD','CANCELLED')) OR
         (platform='shopify' AND COALESCE(marketplace_status,'') IN ('CANCELLED','PENDING','AUTHORIZED','EXPIRED','PARTIALLY_PAID','PARTIALLY_REFUNDED','REFUNDED','VOIDED')) OR
         (platform='walmart' AND COALESCE(marketplace_status,'') IN ('CANCELLED','FRAUD_CANCEL','PO_LINE_AUTOCANCELLED'))))
       AND EXISTS (SELECT 1 FROM customizations c JOIN assets a ON a.customization_id = c.id
                   WHERE c.order_id = orders.id AND c.tenant_id = $5 AND a.tenant_id = $5 AND a.kind = 'production')
     RETURNING id, status, production_review, production_review_note, production_reviewed_at`,
    [body.decision, body.note || null, req.auth!.userId ?? null, id, req.auth!.tenantId],
  );
  if (!result.rowCount) throw new AppError(409, "Commande ou fichiers indisponibles pour validation.", "REVIEW_UNAVAILABLE");
  await pool.query(`INSERT INTO production_review_events (tenant_id, order_id, user_id, decision, note) VALUES ($1,$2,$3,$4,$5)`, [req.auth!.tenantId, id, req.auth!.userId ?? null, body.decision, body.note || null]);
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
       AND ($1 NOT IN ('ready','sent_to_workshop','fulfilled') OR production_review = 'approved'
            OR NOT EXISTS (SELECT 1 FROM customizations c JOIN assets a ON a.customization_id = c.id
                           WHERE c.order_id = orders.id AND c.tenant_id = $3 AND a.tenant_id = $3 AND a.kind = 'production'))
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
      `SELECT platform, marketplace_status, production_review FROM orders WHERE id = $1 AND tenant_id = $2`,
      [orderId, req.auth!.tenantId],
    );
    if (order.rows[0] && order.rows[0].production_review !== 'approved' && ["ready", "sent_to_workshop", "fulfilled"].includes(body.status)) {
      const files = await pool.query(`SELECT 1 FROM customizations c JOIN assets a ON a.customization_id=c.id WHERE c.order_id=$1 AND c.tenant_id=$2 AND a.tenant_id=$2 AND a.kind='production' LIMIT 1`, [orderId, req.auth!.tenantId]);
      if (files.rowCount) throw new AppError(409, "Validez les fichiers de production avant de continuer.", "REVIEW_REQUIRED");
    }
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
