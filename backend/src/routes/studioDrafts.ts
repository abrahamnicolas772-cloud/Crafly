import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireStaff } from "../middleware/auth.js";

export const studioDraftsRouter = Router();
studioDraftsRouter.use(requireStaff);

let tableReady: Promise<void> | undefined;
async function ensureTable() {
  tableReady ??= pool.exec(`CREATE TABLE IF NOT EXISTS studio_drafts (
    tenant_id UUID PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
    option_set_id TEXT NOT NULL,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  await tableReady;
}

studioDraftsRouter.get("/", async (req, res) => {
  await ensureTable();
  const result = await pool.query(
    `SELECT option_set_id, value, updated_at FROM studio_drafts WHERE tenant_id = $1 LIMIT 1`,
    [req.auth!.tenantId],
  );
  const row = result.rows[0];
  res.json({ data: row ? { ...row.value, optionSetId: row.option_set_id, savedAt: row.updated_at } : null });
});

studioDraftsRouter.put("/", async (req, res) => {
  await ensureTable();
  const body = z.object({
    optionSetId: z.string().trim().min(1).max(100),
    value: z.record(z.string(), z.unknown()),
  }).parse(req.body);
  if (JSON.stringify(body.value).length > 7_000_000) {
    res.status(413).json({ error: { message: "Le brouillon dépasse la taille maximale de 7 Mo.", code: "PAYLOAD_TOO_LARGE" } });
    return;
  }
  const result = await pool.query(
    `INSERT INTO studio_drafts (tenant_id, option_set_id, value, updated_at)
     VALUES ($1, $2, $3::jsonb, now())
     ON CONFLICT (tenant_id) DO UPDATE
       SET option_set_id = EXCLUDED.option_set_id, value = EXCLUDED.value, updated_at = now()
     RETURNING option_set_id, value, updated_at`,
    [req.auth!.tenantId, body.optionSetId, JSON.stringify(body.value)],
  );
  const row = result.rows[0];
  res.json({ data: { optionSetId: row.option_set_id, savedAt: row.updated_at } });
});
