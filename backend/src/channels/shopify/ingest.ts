import { pool } from "../../db/pool.js";
import { ingestOrder } from "../../services/orders.js";
import type { NormalizedOrder } from "../types.js";

export async function claimEvent(type: string, externalId: string, payload: unknown) {
  try {
    const inserted = await pool.query(
      `INSERT INTO events (type, external_id, payload)
       VALUES ($1, $2, $3::jsonb)
       RETURNING id`,
      [type, externalId, JSON.stringify(payload ?? {})],
    );
    return inserted.rows[0] as { id: string };
  } catch (error: unknown) {
    const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
    const message = error instanceof Error ? error.message : "";
    if (code === "23505" || /unique/i.test(message)) {
      return null;
    }
    throw error;
  }
}

export async function resolveTenantByShop(shop: string) {
  if (!shop) return null;
  const result = await pool.query(
    `SELECT tenant_id FROM channel_connections
     WHERE channel = 'shopify'
       AND status = 'connected'
       AND credentials->>'shop' = $1
     LIMIT 1`,
    [shop],
  );
  return (result.rows[0]?.tenant_id as string | undefined) ?? null;
}

export async function persistNormalizedOrder(tenantId: string, order: NormalizedOrder, platform: "shopify" | "tiktok" | "walmart" | "etsy" = "shopify") {
  const existing = await pool.query(
    `SELECT id FROM orders WHERE tenant_id = $1 AND platform = $2 AND external_order_id = $3 LIMIT 1`,
    [tenantId, platform, order.externalOrderId],
  );
  const stored = await ingestOrder({
    tenantId,
    platform,
    externalOrderId: order.externalOrderId,
    customerEmail: order.customerEmail,
    lineItems: order.lineItems,
    rawPayload: order.raw,
    placedAt: order.placedAt,
    marketplaceStatus: order.marketplaceStatus,
  });

  // Reconciliation imports and retries must not reset production/customization progress.
  if (existing.rows[0]) return stored as { id: string };

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`DELETE FROM customizations WHERE order_id = $1`, [stored.id]);
  for (const item of order.lineItems) {
    await client.query(
      `INSERT INTO customizations
        (tenant_id, order_id, product_id, product_title, customer_text, font, extra, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, 'received')`,
      [
        tenantId,
        stored.id,
        item.externalProductId || null,
        item.productTitle ?? null,
        item.customization.text ?? null,
        item.customization.font ?? null,
        JSON.stringify({
          imageUrl: item.customization.imageUrl,
          extraFields: item.customization.extraFields ?? {},
          quantity: item.quantity,
        }),
      ],
    );
  }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return stored as { id: string };
}

export async function updateMarketplaceOrderStatus(tenantId: string, platform: "shopify" | "tiktok" | "walmart", externalOrderId: string, marketplaceStatus: string) {
  await pool.query(
    `UPDATE orders SET marketplace_status = $1,
         status = CASE WHEN $1 IN ('UNPAID', 'ON_HOLD', 'CANCELLED') THEN 'received' ELSE status END
     WHERE tenant_id = $2 AND platform = $3 AND external_order_id = $4`,
    [marketplaceStatus, tenantId, platform, externalOrderId],
  );
}
