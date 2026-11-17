import { Router } from "express";
import multer from "multer";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { requireAuth } from "../middleware/auth.js";
import { storeUpload } from "../services/storage.js";

export const uploadsRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

uploadsRouter.post("/", requireAuth, upload.single("file"), async (req, res) => {
  if (!req.file) {
    throw new AppError(400, "file is required", "VALIDATION_ERROR");
  }
  if (!req.file.mimetype.startsWith("image/")) {
    throw new AppError(400, "Only image uploads are allowed", "VALIDATION_ERROR");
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
