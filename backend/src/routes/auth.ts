import bcrypt from "bcryptjs";
import { Router } from "express";
import jwt from "jsonwebtoken";
import multer from "multer";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { env } from "../env.js";
import { AppError } from "../errors.js";
import { requireStaff } from "../middleware/auth.js";
import { storeUpload } from "../services/storage.js";
import { getPlatformSettings } from "../services/platform-settings.js";

export const authRouter = Router();
const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});

async function ensureAvatarColumn() {
  await pool.exec("ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT");
}

const RegisterSchema = z.object({
  tenantName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  tenantSlug: z.string().optional(),
});

authRouter.post("/register", async (req, res) => {
  const body = RegisterSchema.parse(req.body);
  const slug = slugify(body.tenantName);
  const passwordHash = await bcrypt.hash(body.password, 12);
  const settings = await getPlatformSettings();
  const starterQuota = settings.plans.find((plan) => plan.id === "starter")?.orderQuota ?? 300;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const tenant = await client.query(
      `INSERT INTO tenants (name, slug, plan, monthly_order_quota)
       VALUES ($1, $2, 'starter', $3)
       RETURNING *`,
      [body.tenantName, slug, starterQuota],
    );
    const user = await client.query(
      `INSERT INTO users (tenant_id, email, password_hash, role)
       VALUES ($1, $2, $3, 'owner')
       RETURNING id, tenant_id, email, role, created_at`,
      [tenant.rows[0].id, body.email.toLowerCase(), passwordHash],
    );
    await client.query("COMMIT");
    res.status(201).json({
      tenant: tenant.rows[0],
      user: user.rows[0],
      token: signToken(user.rows[0]),
    });
  } catch (error: unknown) {
    await client.query("ROLLBACK");
    if (isUniqueViolation(error)) {
      throw new AppError(409, "Tenant slug or email already exists", "CONFLICT");
    }
    throw error;
  } finally {
    client.release();
  }
});

authRouter.post("/login", async (req, res) => {
  const body = LoginSchema.parse(req.body);
  const result = await pool.query(
    `SELECT u.id, u.tenant_id, u.email, u.role, u.password_hash, t.slug
     FROM users u
     JOIN tenants t ON t.id = u.tenant_id
     WHERE u.email = $1
       AND ($2::text IS NULL OR t.slug = $2)
     ORDER BY u.created_at ASC
     LIMIT 1`,
    [body.email.toLowerCase(), body.tenantSlug ?? null],
  );
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(body.password, user.password_hash))) {
    throw new AppError(401, "Invalid credentials", "INVALID_CREDENTIALS");
  }
  res.json({
    user: { id: user.id, tenantId: user.tenant_id, email: user.email, role: user.role },
    token: signToken(user),
  });
});

authRouter.post("/forgot-password", async (req, res) => {
  const body = z.object({ email: z.string().email() }).parse(req.body);
  const result = await pool.query(
    `SELECT u.id FROM users u WHERE u.email = $1 ORDER BY u.created_at ASC LIMIT 1`,
    [body.email.toLowerCase()],
  );
  const user = result.rows[0];
  if (!user) {
    throw new AppError(404, "Aucun compte avec cet email", "NOT_FOUND");
  }
  res.json({
    resetToken: jwt.sign({ sub: user.id, purpose: "reset" }, env.JWT_SECRET, { expiresIn: "15m" }),
  });
});

authRouter.post("/reset-password", async (req, res) => {
  const body = z.object({
    token: z.string().min(10),
    password: z.string().min(8),
  }).parse(req.body);
  let payload: jwt.JwtPayload & { purpose?: string };
  try {
    payload = jwt.verify(body.token, env.JWT_SECRET) as jwt.JwtPayload & { purpose?: string };
  } catch {
    throw new AppError(400, "Lien expiré ou invalide", "INVALID_TOKEN");
  }
  if (payload.purpose !== "reset" || typeof payload.sub !== "string") {
    throw new AppError(400, "Lien expiré ou invalide", "INVALID_TOKEN");
  }
  const passwordHash = await bcrypt.hash(body.password, 12);
  await pool.query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [passwordHash, payload.sub]);
  res.json({ ok: true });
});

authRouter.get("/me", requireStaff, async (req, res) => {
  await ensureAvatarColumn();
  const result = await pool.query(
    `SELECT u.id, u.email, u.role, u.avatar_url, t.id AS tenant_id, t.name, t.slug, t.plan, t.status, t.monthly_order_quota
     FROM users u
     JOIN tenants t ON t.id = u.tenant_id
     WHERE u.id = $1`,
    [req.auth!.userId],
  );
  res.json(result.rows[0] ?? null);
});

authRouter.post("/avatar", requireStaff, avatarUpload.single("file"), async (req, res) => {
  await ensureAvatarColumn();
  if (!req.file) {
    throw new AppError(400, "file is required", "VALIDATION_ERROR");
  }
  if (!req.file.mimetype.startsWith("image/")) {
    throw new AppError(400, "Only image uploads are allowed", "VALIDATION_ERROR");
  }
  const stored = await storeUpload(req.file);
  await pool.query(`UPDATE users SET avatar_url = $1 WHERE id = $2`, [stored.url, req.auth!.userId]);
  res.json({ avatar_url: stored.url });
});

authRouter.delete("/avatar", requireStaff, async (req, res) => {
  await ensureAvatarColumn();
  await pool.query(`UPDATE users SET avatar_url = NULL WHERE id = $1`, [req.auth!.userId]);
  res.json({ avatar_url: null });
});

function signToken(user: { id: string; tenant_id: string; role: string }) {
  return jwt.sign({ sub: user.id, tenantId: user.tenant_id, role: user.role }, env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

function isUniqueViolation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}
