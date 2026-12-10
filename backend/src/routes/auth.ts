import bcrypt from "bcryptjs";
import { Router } from "express";
import jwt from "jsonwebtoken";
import multer from "multer";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { env } from "../env.js";
import { AppError } from "../errors.js";
import { requireStaff } from "../middleware/auth.js";
import { storeUpload, validateImageUpload } from "../services/storage.js";
import { getPlatformSettings } from "../services/platform-settings.js";
import { sendPasswordResetEmail } from "../services/email.js";

export const authRouter = Router();
const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});
let resetTableReady: Promise<void> | null = null;

async function ensureResetTable() {
  resetTableReady ??= pool.exec(`CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`).catch((error) => {
    resetTableReady = null;
    throw error;
  });
  await resetTableReady;
}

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
  if (isConfiguredAdminEmail(body.email)) {
    throw new AppError(403, "Cette adresse est réservée à un compte administrateur configuré.", "ADMIN_ACCOUNT_RESERVED");
  }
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
  const isPlatformAdmin = isConfiguredAdminEmail(body.email);
  if (user.role === "admin" && env.NODE_ENV === "production" && !isPlatformAdmin) {
    throw new AppError(403, "Cette adresse n’est pas autorisée comme administrateur de la plateforme.", "ADMIN_EMAIL_NOT_ALLOWED");
  }
  // Only pre-existing accounts can be promoted by the allowlist; public signup
  // is blocked for these addresses so nobody can claim an admin identity.
  const authenticatedUser = isPlatformAdmin ? { ...user, role: "admin" } : user;
  res.json({
    user: { id: authenticatedUser.id, tenantId: authenticatedUser.tenant_id, email: authenticatedUser.email, role: authenticatedUser.role },
    token: signToken(authenticatedUser),
  });
});

authRouter.post("/forgot-password", async (req, res) => {
  await ensureResetTable();
  const body = z.object({ email: z.string().email() }).parse(req.body);
  const result = await pool.query(
    `SELECT u.id, u.email FROM users u WHERE u.email = $1 ORDER BY u.created_at ASC LIMIT 1`,
    [body.email.toLowerCase()],
  );
  const user = result.rows[0];
  if (user) {
    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await pool.query(`DELETE FROM password_reset_tokens WHERE user_id = $1 AND used_at IS NULL`, [user.id]);
    await pool.query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, now() + interval '15 minutes')`,
      [user.id, tokenHash],
    );
    void sendPasswordResetEmail(user.email, token).catch(async (error) => {
      await pool.query(`DELETE FROM password_reset_tokens WHERE token_hash = $1`, [tokenHash]).catch(() => undefined);
      console.error("Password reset email could not be sent.", error instanceof Error ? error.message : "unknown error");
    });
  }
  // Same response for known and unknown email addresses to prevent account enumeration.
  res.status(202).json({ ok: true, message: "Si le compte existe, un lien de réinitialisation sera envoyé." });
});

authRouter.post("/reset-password", async (req, res) => {
  await ensureResetTable();
  const body = z.object({
    token: z.string().min(10),
    password: z.string().min(8),
  }).parse(req.body);
  const tokenHash = createHash("sha256").update(body.token).digest("hex");
  const passwordHash = await bcrypt.hash(body.password, 12);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const claimed = await client.query(
      `UPDATE password_reset_tokens SET used_at = now()
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
       RETURNING user_id, token_hash`,
      [tokenHash],
    );
    const userId = claimed.rows[0]?.user_id;
    if (!userId) throw new AppError(400, "Lien expiré ou invalide", "INVALID_TOKEN");
    const updated = await client.query(`UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING id`, [passwordHash, userId]);
    if (!updated.rowCount) throw new AppError(400, "Lien expiré ou invalide", "INVALID_TOKEN");
    await client.query("DELETE FROM password_reset_tokens WHERE user_id = $1 AND token_hash <> $2", [userId, claimed.rows[0].token_hash]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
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
  validateImageUpload(req.file);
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

function isConfiguredAdminEmail(email: string) {
  const normalized = email.trim().toLowerCase();
  return env.ADMIN_EMAILS.split(",").some((configured) => configured.trim().toLowerCase() === normalized);
}
