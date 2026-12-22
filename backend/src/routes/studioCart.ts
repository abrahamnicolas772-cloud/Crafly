import { Router } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { requireStaff, requirePaidPlan } from "../middleware/auth.js";

export const studioCartRouter = Router();
studioCartRouter.use(requireStaff);
studioCartRouter.use(requirePaidPlan);

const CartLine = z.object({
  id: z.string().min(1).max(100),
  productId: z.string().min(1).max(100),
  title: z.string().min(1).max(160),
  photo: z.string().max(2000),
  overlay: z.string().max(250000).nullable(),
  text: z.string().max(500),
  font: z.string().max(100),
  finish: z.string().max(200),
  giftWrap: z.boolean(),
  total: z.number().min(0).max(100000),
  currency: z.enum(["USD", "EUR", "CAD"]).optional(),
  design: z.record(z.string(), z.unknown()).optional(),
  productionFiles: z.array(z.object({ id: z.string().uuid(), side: z.enum(["front", "back", "sleeve", "sleeve-left", "sleeve-right", "neck-inner"]), name: z.string().max(160), width: z.number().int().positive(), height: z.number().int().positive(), dpi: z.number().positive(), warnings: z.array(z.string().max(300)).max(100) })).max(5).optional(),
  qty: z.number().int().min(1).max(99),
});

let tableReady: Promise<void> | undefined;
async function ensureTable() {
  tableReady ??= pool.exec(`CREATE TABLE IF NOT EXISTS studio_carts (
    tenant_id UUID PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
    lines JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  ALTER TABLE orders ADD COLUMN IF NOT EXISTS idempotency_key TEXT;
  CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_tenant_idempotency
    ON orders (tenant_id, idempotency_key) WHERE idempotency_key IS NOT NULL;`).catch((error) => {
    tableReady = undefined;
    throw error;
  });
  await tableReady;
}

studioCartRouter.get("/", async (req, res) => {
  await ensureTable();
  const result = await pool.query(`SELECT lines FROM studio_carts WHERE tenant_id = $1 LIMIT 1`, [req.auth!.tenantId]);
  res.json({ data: result.rows[0]?.lines ?? null });
});

studioCartRouter.put("/", async (req, res) => {
  await ensureTable();
  const body = z.object({ lines: z.array(CartLine).max(30) }).parse(req.body);
  if (Buffer.byteLength(JSON.stringify(body.lines), "utf8") > 5_000_000) {
    res.status(413).json({ error: { message: "Le panier dépasse la taille maximale autorisée.", code: "PAYLOAD_TOO_LARGE" } });
    return;
  }
  await pool.query(
    `INSERT INTO studio_carts (tenant_id, lines, updated_at)
     VALUES ($1, $2::jsonb, now())
     ON CONFLICT (tenant_id) DO UPDATE SET lines = EXCLUDED.lines, updated_at = now()`,
    [req.auth!.tenantId, JSON.stringify(body.lines)],
  );
  res.json({ data: true });
});

studioCartRouter.post("/order", async (req, res) => {
  await ensureTable();
  const body = z.object({ idempotencyKey: z.string().uuid() }).parse(req.body);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await client.query(
      `SELECT id, external_order_id, status, marketplace_status, placed_at
       FROM orders WHERE tenant_id = $1 AND idempotency_key = $2 LIMIT 1`,
      [req.auth!.tenantId, body.idempotencyKey],
    );
    if (existing.rows[0]) {
      await client.query("COMMIT");
      res.json({ data: existing.rows[0], idempotent: true });
      return;
    }

    const tenant = await client.query(
      `SELECT status, monthly_order_quota, plan FROM tenants WHERE id = $1 FOR UPDATE`,
      [req.auth!.tenantId],
    );
    const tenantRow = tenant.rows[0] as { status: string; monthly_order_quota: number | null; plan: string } | undefined;
    if (!tenantRow) throw new AppError(404, "Boutique introuvable.", "NOT_FOUND");
    if (tenantRow.status !== "active") throw new AppError(403, "Cette boutique est suspendue.", "TENANT_SUSPENDED");

    // Recheck after locking the tenant so simultaneous retries share the same order.
    const retry = await client.query(
      `SELECT id, external_order_id, status, marketplace_status, placed_at
       FROM orders WHERE tenant_id = $1 AND idempotency_key = $2 LIMIT 1`,
      [req.auth!.tenantId, body.idempotencyKey],
    );
    if (retry.rows[0]) {
      await client.query("COMMIT");
      res.json({ data: retry.rows[0], idempotent: true });
      return;
    }

    const cartResult = await client.query(
      `SELECT lines FROM studio_carts WHERE tenant_id = $1 FOR UPDATE`,
      [req.auth!.tenantId],
    );
    const lines = z.array(CartLine).min(1).max(30).parse(cartResult.rows[0]?.lines ?? []);
    if (new Set(lines.map((line) => line.currency ?? "USD")).size > 1) {
      throw new AppError(400, "Le panier doit utiliser une seule devise.", "MIXED_CURRENCIES");
    }
    if (tenantRow.monthly_order_quota != null && !(tenantRow.plan === "scale" && tenantRow.monthly_order_quota === 0)) {
      const used = await client.query(
        `SELECT count(*)::int AS n FROM orders WHERE tenant_id = $1 AND placed_at >= date_trunc('month', now())`,
        [req.auth!.tenantId],
      );
      if (used.rows[0].n >= tenantRow.monthly_order_quota) {
        throw new AppError(402, "Le quota mensuel de commandes est atteint.", "QUOTA_EXCEEDED");
      }
    }

    const id = randomUUID();
    const orderNumber = `ST-${id.slice(0, 8).toUpperCase()}`;
    const total = lines.reduce((sum, line) => sum + line.total * line.qty, 0);
    const currency = lines[0].currency ?? "USD";
    const assetIds = [...new Set(lines.flatMap((line) => line.productionFiles?.map((file) => file.id) ?? []))];
    if (assetIds.length) {
      const owned = await client.query(`SELECT id FROM assets WHERE tenant_id = $1 AND kind = 'production' AND id = ANY($2::uuid[])`, [req.auth!.tenantId, assetIds]);
      if (owned.rows.length !== assetIds.length) throw new AppError(400, "Fichier de production introuvable.", "INVALID_PRODUCTION_FILE");
    }
    const lineItems = lines.map((line) => ({
      externalProductId: line.productId,
      productTitle: line.title,
      quantity: line.qty,
      unitPrice: line.total,
      currency: line.currency ?? "USD",
      customization: { text: line.text, font: line.font, imageUrl: line.overlay ?? line.photo, design: line.design },
    }));
    const userResult = req.auth!.userId
      ? await client.query(`SELECT email FROM users WHERE id = $1 AND tenant_id = $2`, [req.auth!.userId, req.auth!.tenantId])
      : null;
    const orderResult = await client.query(
      `INSERT INTO orders
        (id, tenant_id, platform, external_order_id, idempotency_key, customer_email,
         marketplace_status, line_items, raw_payload, placed_at)
       VALUES ($1, $2, 'manual', $3, $4, $5, 'PAYMENT_PENDING', $6::jsonb, $7::jsonb, now())
       RETURNING id, external_order_id, status, marketplace_status, placed_at`,
      [
        id, req.auth!.tenantId, orderNumber, body.idempotencyKey,
        userResult?.rows[0]?.email ?? null,
        JSON.stringify(lineItems),
        JSON.stringify({ source: "studio", total, currency, paymentStatus: "pending", paymentProvider: null }),
      ],
    );
    for (const line of lines) {
      const customization = await client.query(
        `INSERT INTO customizations (tenant_id, order_id, product_id, product_title, customer_text, font, extra)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb) RETURNING id`,
        [
          req.auth!.tenantId, id, line.productId, line.title, line.text || null, line.font || null,
          JSON.stringify({ quantity: line.qty, imageUrl: line.overlay ?? line.photo, photo: line.photo, finish: line.finish, giftWrap: line.giftWrap, unitPrice: line.total, currency: line.currency ?? "USD", design: line.design, productionFiles: line.productionFiles ?? [] }),
        ],
      );
      const files = line.productionFiles?.map((file) => file.id) ?? [];
      if (files.length) await client.query(`UPDATE assets SET customization_id = $1 WHERE tenant_id = $2 AND id = ANY($3::uuid[]) AND kind = 'production'`, [customization.rows[0].id, req.auth!.tenantId, files]);
    }
    await client.query(`DELETE FROM studio_carts WHERE tenant_id = $1`, [req.auth!.tenantId]);
    await client.query("COMMIT");
    res.status(201).json({ data: orderResult.rows[0], total, currency, idempotent: false });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});
