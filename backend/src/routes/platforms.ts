import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireStaff } from "../middleware/auth.js";

export const platformsRouter = Router();
platformsRouter.use(requireStaff);

const UpsertSchema = z.object({
  platform: z.enum(["shopify", "tiktok", "walmart", "etsy"]),
  storeIdentifier: z.string().min(1),
  accessToken: z.string().optional(),
  webhookSecret: z.string().optional(),
  status: z.enum(["disconnected", "connected", "error"]).default("connected"),
});

platformsRouter.get("/", async (req, res) => {
  const result = await pool.query(
    `SELECT id, platform, store_identifier, status, metadata, created_at
     FROM platform_connections WHERE tenant_id = $1 ORDER BY platform`,
    [req.auth!.tenantId],
  );
  res.json({ data: result.rows });
});

platformsRouter.post("/", async (req, res) => {
  const body = UpsertSchema.parse(req.body);
  const result = await pool.query(
    `INSERT INTO platform_connections
      (tenant_id, platform, store_identifier, access_token, webhook_secret, status)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (tenant_id, platform, store_identifier)
     DO UPDATE SET
       access_token = EXCLUDED.access_token,
       webhook_secret = COALESCE(EXCLUDED.webhook_secret, platform_connections.webhook_secret),
       status = EXCLUDED.status
     RETURNING id, platform, store_identifier, status, created_at`,
    [
      req.auth!.tenantId,
      body.platform,
      body.storeIdentifier,
      body.accessToken ?? null,
      body.webhookSecret ?? null,
      body.status,
    ],
  );
  res.status(201).json(result.rows[0]);
});
