import { createHash, randomBytes } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { routeParam } from "../http.js";
import { requireStaff } from "../middleware/auth.js";

export const apiKeysRouter = Router();

apiKeysRouter.use(requireStaff);

apiKeysRouter.get("/", async (req, res) => {
  const result = await pool.query(
    `SELECT id, name, prefix, created_at, last_used_at, revoked_at
     FROM api_keys WHERE tenant_id = $1 ORDER BY created_at DESC`,
    [req.auth!.tenantId],
  );
  res.json({ data: result.rows });
});

apiKeysRouter.post("/", async (req, res) => {
  const body = z.object({ name: z.string().min(1).default("Widget") }).parse(req.body ?? {});
  const rawKey = `pk_live_${randomBytes(24).toString("hex")}`;
  const inserted = await pool.query(
    `INSERT INTO api_keys (tenant_id, name, prefix, key_hash)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, prefix, created_at`,
    [
      req.auth!.tenantId,
      body.name,
      rawKey.slice(0, 16),
      createHash("sha256").update(rawKey).digest("hex"),
    ],
  );
  res.status(201).json({ ...inserted.rows[0], key: rawKey });
});

apiKeysRouter.delete("/:id", async (req, res) => {
  const result = await pool.query(
    `UPDATE api_keys SET revoked_at = now()
     WHERE id = $1 AND tenant_id = $2 AND revoked_at IS NULL
     RETURNING id`,
    [routeParam(req.params.id), req.auth!.tenantId],
  );
  if (!result.rowCount) {
    throw new AppError(404, "API key not found", "NOT_FOUND");
  }
  res.status(204).end();
});
