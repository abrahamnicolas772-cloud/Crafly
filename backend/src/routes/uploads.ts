import { Router } from "express";
import multer from "multer";
import path from "node:path";
import { access, readFile } from "node:fs/promises";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { requireAuth, requireStaff, requireWidgetOrigin, requirePaidPlan } from "../middleware/auth.js";
import { storeUpload, verifyLocalUploadSignature } from "../services/storage.js";
import { env } from "../env.js";
import { randomUUID } from "node:crypto";
import { exportSchema, renderExport } from "../services/render-export.js";

export const uploadsRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

const chunkUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });
let chunkTable: Promise<unknown> | undefined;

uploadsRouter.post("/render-export", requireStaff, async (req, res) => {
  if (!["owner", "admin"].includes(req.auth!.role ?? "")) throw new AppError(403, "Owner required.", "FORBIDDEN");
  const input = exportSchema.parse(req.body);
  const tenantId = req.auth!.tenantId;
  const access = await pool.query(`SELECT 1 FROM tenant_subscriptions WHERE tenant_id=$1 AND status IN ('active','trialing')
    UNION ALL SELECT 1 FROM paypal_subscriptions WHERE tenant_id=$1 AND status='ACTIVE' LIMIT 1`, [tenantId]);
  if (!access.rows.length && req.auth!.role !== "admin") {
    const credit = await pool.query("SELECT 1 FROM export_credits WHERE tenant_id=$1 AND used_at IS NULL LIMIT 1", [tenantId]);
    const trial = await pool.query("SELECT 1 FROM studio_trials WHERE tenant_id=$1 AND used_at IS NULL", [tenantId]);
    if (!credit.rows.length && !trial.rows.length) throw new AppError(402, "Purchase an export first.", "EXPORT_CREDIT_REQUIRED");
  }
  const png = await renderExport(input);
  if (!access.rows.length && req.auth!.role !== "admin") {
    const trial = await pool.query("UPDATE studio_trials SET used_at=now() WHERE tenant_id=$1 AND used_at IS NULL RETURNING tenant_id", [tenantId]);
    const credit = trial.rows.length ? trial : await pool.query(`UPDATE export_credits SET used_at=now() WHERE id=(
      SELECT id FROM export_credits WHERE tenant_id=$1 AND used_at IS NULL ORDER BY created_at
      FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING id`, [tenantId]);
    if (!credit.rows.length) throw new AppError(402, "Purchase an export first.", "EXPORT_CREDIT_REQUIRED");
  }
  res.setHeader("Cache-Control", "private, no-store");
  res.type("png").send(png);
});

uploadsRouter.post("/production/chunk", requireStaff, requirePaidPlan, chunkUpload.single("file"), async (req, res) => {
  const { uploadId, index, total } = req.body as Record<string, string>;
  const part = Number(index), count = Number(total);
  if (!req.file || !req.file.buffer.length || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uploadId ?? "") || !Number.isInteger(part) || !Number.isInteger(count) || count < 1 || count > 25 || part < 0 || part >= count) {
    throw new AppError(400, "Fragment invalide.", "INVALID_CHUNK");
  }
  chunkTable ??= pool.exec(`CREATE TABLE IF NOT EXISTS production_upload_chunks (
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, upload_id UUID NOT NULL,
    part INTEGER NOT NULL, data BYTEA NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (tenant_id, upload_id, part))`).catch((error) => { chunkTable = undefined; throw error; });
  await chunkTable;
  await pool.query(`DELETE FROM production_upload_chunks WHERE created_at < now() - interval '1 day'`);
  await pool.query(`INSERT INTO production_upload_chunks (tenant_id, upload_id, part, data) VALUES ($1,$2,$3,$4)
    ON CONFLICT (tenant_id, upload_id, part) DO UPDATE SET data = EXCLUDED.data`, [req.auth!.tenantId, uploadId, part, req.file.buffer]);
  if (part !== count - 1) { res.json({ received: true }); return; }
  const size = await pool.query(`SELECT coalesce(sum(octet_length(data)), 0)::bigint AS bytes, count(*)::int AS parts
    FROM production_upload_chunks WHERE tenant_id=$1 AND upload_id=$2`, [req.auth!.tenantId, uploadId]);
  if (Number(size.rows[0].bytes) > 50 * 1024 * 1024 || size.rows[0].parts > count) {
    throw new AppError(413, "Fichier de production trop volumineux.", "PAYLOAD_TOO_LARGE");
  }
  const chunks = await pool.query(`SELECT part, data FROM production_upload_chunks WHERE tenant_id=$1 AND upload_id=$2 ORDER BY part`, [req.auth!.tenantId, uploadId]);
  if (chunks.rows.length !== count || chunks.rows.some((row, i) => row.part !== i)) throw new AppError(400, "Fragments manquants.", "INVALID_CHUNK");
  const buffer = Buffer.concat(chunks.rows.map((row) => row.data as Buffer));
  const file = { buffer, size: buffer.length, mimetype: "image/png", originalname: `${randomUUID()}.png` } as Express.Multer.File;
  const stored = await storeUpload(file);
  const asset = await pool.query(`INSERT INTO assets (tenant_id, kind, storage_driver, storage_key, url, mime_type, byte_size)
    VALUES ($1,'production',$2,$3,$4,$5,$6) RETURNING id`, [req.auth!.tenantId, stored.driver, stored.key, stored.url, stored.mimeType, stored.byteSize]);
  await pool.query(`DELETE FROM production_upload_chunks WHERE tenant_id=$1 AND upload_id=$2`, [req.auth!.tenantId, uploadId]);
  res.status(201).json({ id: asset.rows[0].id });
});

uploadsRouter.get("/production/:id", requireStaff, requirePaidPlan, async (req, res) => {
  const id = String(req.params.id);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new AppError(404, "Fichier introuvable.", "NOT_FOUND");
  const result = await pool.query(`SELECT storage_driver, storage_key, url FROM assets WHERE id = $1 AND tenant_id = $2 AND kind = 'production'`, [id, req.auth!.tenantId]);
  const asset = result.rows[0];
  if (!asset) throw new AppError(404, "Fichier introuvable.", "NOT_FOUND");
  res.setHeader("Cache-Control", "private, no-store");
  res.type("png");
  if (asset.storage_driver === "local") {
    const root = path.resolve(env.UPLOAD_DIR);
    const file = path.resolve(root, asset.storage_key);
    if (!file.startsWith(`${root}${path.sep}`)) throw new AppError(404, "Fichier introuvable.", "NOT_FOUND");
    res.send(await readFile(file));
  } else {
    const response = await fetch(asset.url);
    if (!response.ok) throw new AppError(502, "Stockage indisponible.", "STORAGE_ERROR");
    res.send(Buffer.from(await response.arrayBuffer()));
  }
});

uploadsRouter.get("/:date/:filename", async (req, res, next) => {
  const date = String(req.params.date);
  const filename = String(req.params.filename);
  const key = `${date}/${filename}`;
  const expires = String(req.query.expires ?? "");
  const signature = String(req.query.signature ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^[0-9a-f-]{36}\.(?:png|jpe?g|webp)$/.test(filename) || !verifyLocalUploadSignature(key, expires, signature)) {
    res.status(404).end();
    return;
  }
  const root = path.resolve(env.UPLOAD_DIR);
  const file = path.resolve(root, date, filename);
  if (!file.startsWith(`${root}${path.sep}`)) {
    res.status(404).end();
    return;
  }
  try {
    await access(file);
  } catch {
    res.status(404).end();
    return;
  }
  res.setHeader("Cache-Control", "private, no-store");
  res.sendFile(file, (error) => { if (error) next(error); });
});

uploadsRouter.post("/", requireAuth, requireWidgetOrigin, upload.single("file"), async (req, res) => {
  if (!req.file) {
    throw new AppError(400, "file is required", "VALIDATION_ERROR");
  }
  const stored = await storeUpload(req.file);
  const customizationId = typeof req.body?.customizationId === "string" ? req.body.customizationId : null;
  const kind = req.body?.kind === "preview" || req.body?.kind === "production" ? req.body.kind : "original";
  if (kind === "production") throw new AppError(403, "Use the protected production export endpoint.", "EXPORT_REQUIRED");

  const result = await pool.query(
    `INSERT INTO assets (tenant_id, customization_id, kind, storage_driver, storage_key, url, mime_type, byte_size)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      req.auth!.tenantId,
      customizationId,
      kind,
      stored.driver,
      stored.key,
      stored.url,
      stored.mimeType,
      stored.byteSize,
    ],
  );
  res.status(201).json(result.rows[0]);
});
