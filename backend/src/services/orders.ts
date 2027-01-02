import { pool, type DbClient } from "../db/pool.js";
import { AppError } from "../errors.js";

export type IngestOrderInput = {
  tenantId: string;
  platform: "shopify" | "tiktok" | "walmart" | "etsy" | "manual";
  externalOrderId: string;
  customerEmail?: string | null;
  lineItems: unknown;
  rawPayload: unknown;
  placedAt?: Date;
  marketplaceStatus?: string;
};

export async function ingestOrder(input: IngestOrderInput) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await client.query(
      `SELECT id FROM orders WHERE tenant_id = $1 AND platform = $2 AND external_order_id = $3 LIMIT 1`,
      [input.tenantId, input.platform, input.externalOrderId],
    );
    if (!existing.rows[0]) {
      // Serialize new orders per tenant before checking the monthly quota.
      await client.query(`SELECT id FROM tenants WHERE id=$1 FOR UPDATE`, [input.tenantId]);
      const duplicate = await client.query(`SELECT id FROM orders WHERE tenant_id=$1 AND platform=$2 AND external_order_id=$3`,
        [input.tenantId, input.platform, input.externalOrderId]);
      if (!duplicate.rowCount) await assertQuota(client, input.tenantId);
    }
    const order = await client.query(
      `INSERT INTO orders
        (tenant_id, platform, external_order_id, customer_email, line_items, raw_payload, placed_at, marketplace_status)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, $8)
       ON CONFLICT (tenant_id, platform, external_order_id)
       DO UPDATE SET
         customer_email = COALESCE(EXCLUDED.customer_email, orders.customer_email),
         line_items = EXCLUDED.line_items,
         raw_payload = EXCLUDED.raw_payload,
         marketplace_status = COALESCE(EXCLUDED.marketplace_status, orders.marketplace_status),
         status = CASE WHEN EXCLUDED.marketplace_status IN ('UNPAID', 'ON_HOLD', 'CANCELLED', 'PENDING', 'AUTHORIZED', 'EXPIRED', 'PARTIALLY_PAID', 'PARTIALLY_REFUNDED', 'REFUNDED', 'VOIDED') THEN 'received' ELSE orders.status END
       RETURNING *`,
      [
        input.tenantId,
        input.platform,
        input.externalOrderId,
        input.customerEmail || null,
        JSON.stringify(input.lineItems ?? []),
        JSON.stringify(input.rawPayload ?? {}),
        input.placedAt ?? new Date(),
        input.marketplaceStatus ?? null,
      ],
    );
    await client.query("COMMIT");
    return order.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function assertQuota(client: DbClient, tenantId: string) {
  const tenant = await client.query(
    `SELECT monthly_order_quota, status, plan FROM tenants WHERE id = $1`,
    [tenantId],
  );
  const row = tenant.rows[0] as { monthly_order_quota: number | null; status: string; plan: string } | undefined;
  if (!row) {
    throw new AppError(404, "Tenant not found", "NOT_FOUND");
  }
  if (row.status !== "active") {
    throw new AppError(403, "Tenant is suspended", "TENANT_SUSPENDED");
  }
  if (row.monthly_order_quota == null || (row.plan === "scale" && row.monthly_order_quota === 0)) {
    return;
  }
  const count = await client.query(
    `SELECT count(*)::int AS n FROM orders
     WHERE tenant_id = $1
       AND placed_at >= date_trunc('month', now())`,
    [tenantId],
  );
  if (count.rows[0].n >= row.monthly_order_quota) {
    throw new AppError(402, "Monthly order quota reached", "QUOTA_EXCEEDED");
  }
}

export function propertiesFromShopifyLineItems(lineItems: unknown) {
  if (!Array.isArray(lineItems)) return [];
  return lineItems.map((item) => {
    const record = item as {
      title?: string;
      sku?: string;
      properties?: Array<{ name?: string; value?: string }> | Record<string, string>;
    };
    const props = Array.isArray(record.properties)
      ? Object.fromEntries(record.properties.map((p) => [p.name ?? "", p.value ?? ""]))
      : (record.properties ?? {});
    return {
      productTitle: record.title,
      productId: record.sku,
      customerText: props.text ?? props.Text ?? props.custom_text,
      font: props.font ?? props.Font,
      extra: props,
    };
  });
}
