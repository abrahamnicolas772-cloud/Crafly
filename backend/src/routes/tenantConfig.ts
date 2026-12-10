import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { routeParam } from "../http.js";
import { requireStaff } from "../middleware/auth.js";
import { clearTenantAllowedOriginsCache } from "../services/allowed-origins.js";

export const tenantConfigRouter = Router();
tenantConfigRouter.use(requireStaff);

const ConfigKey = z.enum(["merchant_settings", "option_sets"]);
let tableReady: Promise<void> | null = null;

async function ensureTenantConfigsTable() {
  if (!tableReady) {
    tableReady = pool.exec(`CREATE TABLE IF NOT EXISTS tenant_configs (
      tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      config_key TEXT NOT NULL CHECK (config_key IN ('merchant_settings', 'option_sets')),
      value JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (tenant_id, config_key)
    )`).catch((error) => {
      tableReady = null;
      throw error;
    });
  }
  await tableReady;
}

tenantConfigRouter.get("/:key", async (req, res) => {
  await ensureTenantConfigsTable();
  const key = ConfigKey.parse(routeParam(req.params.key));
  const result = await pool.query(
    `SELECT value, updated_at FROM tenant_configs WHERE tenant_id = $1 AND config_key = $2 LIMIT 1`,
    [req.auth!.tenantId, key],
  );
  res.json({ data: result.rows[0] ?? null });
});

tenantConfigRouter.put("/:key", async (req, res) => {
  await ensureTenantConfigsTable();
  const key = ConfigKey.parse(routeParam(req.params.key));
  const body = z.object({ value: z.unknown() }).parse(req.body);
  if (key === "merchant_settings") z.record(z.string(), z.unknown()).parse(body.value);
  else z.array(z.unknown()).parse(body.value);
  const serialized = JSON.stringify(body.value);
  if (serialized.length > 1_500_000) {
    throw new AppError(413, "Cette configuration dépasse la taille autorisée", "CONFIG_TOO_LARGE");
  }
  const result = await pool.query(
    `INSERT INTO tenant_configs (tenant_id, config_key, value, updated_at)
     VALUES ($1, $2, $3::jsonb, now())
     ON CONFLICT (tenant_id, config_key)
     DO UPDATE SET value = EXCLUDED.value, updated_at = now()
     RETURNING value, updated_at`,
    [req.auth!.tenantId, key, serialized],
  );
  if (key === "merchant_settings") clearTenantAllowedOriginsCache(req.auth!.tenantId);
  res.json({ data: result.rows[0] });
});
