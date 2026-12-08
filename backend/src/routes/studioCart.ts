import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireStaff } from "../middleware/auth.js";

export const studioCartRouter = Router();
studioCartRouter.use(requireStaff);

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
  qty: z.number().int().min(1).max(99),
});

let tableReady: Promise<void> | undefined;
async function ensureTable() {
  tableReady ??= pool.exec(`CREATE TABLE IF NOT EXISTS studio_carts (
    tenant_id UUID PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
    lines JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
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
