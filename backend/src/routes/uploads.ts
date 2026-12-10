import { Router } from "express";
import multer from "multer";
import path from "node:path";
import { access } from "node:fs/promises";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { requireAuth, requireWidgetOrigin } from "../middleware/auth.js";
import { storeUpload, verifyLocalUploadSignature } from "../services/storage.js";
import { env } from "../env.js";

export const uploadsRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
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
