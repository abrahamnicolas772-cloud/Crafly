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

export async function persistNormalizedOrder(tenantId: string, order: NormalizedOrder) {
  const stored = await ingestOrder({
    tenantId,
    platform: "shopify",
    externalOrderId: order.externalOrderId,
    customerEmail: order.customerEmail,
    lineItems: order.lineItems,
    rawPayload: order.raw,
  });

  for (const item of order.lineItems) {
    await pool.query(
      `INSERT INTO customizations
        (tenant_id, order_id, product_id, product_title, customer_text, font, extra, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, 'received')`,
      [
        tenantId,
        stored.id,
        item.externalProductId || null,
        null,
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
  return stored as { id: string };
}
