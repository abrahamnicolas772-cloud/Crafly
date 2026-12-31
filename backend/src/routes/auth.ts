import bcrypt from "bcryptjs";
import { Router } from "express";
import jwt from "jsonwebtoken";
import multer from "multer";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { env } from "../env.js";
import { AppError } from "../errors.js";
import { requireStaff } from "../middleware/auth.js";
import { storeUpload, validateImageUpload } from "../services/storage.js";
import { getPlatformSettings } from "../services/platform-settings.js";
import { sendPasswordResetEmail, sendAccountEmail } from "../services/email.js";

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
  password: z.string().min(12).regex(/[a-z]/).regex(/[A-Z]/).regex(/\d/).regex(/[^A-Za-z0-9]/),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  tenantSlug: z.string().optional(),
  turnstileToken: z.string().max(2048).optional(),
});

authRouter.post("/bootstrap-admin", async (req, res) => {
  const token = req.header("x-admin-bootstrap-token") ?? "";
  const configuredToken = env.ADMIN_BOOTSTRAP_TOKEN;
  const suppliedBytes = Buffer.from(token);
  const configuredBytes = Buffer.from(configuredToken);
  if (!configuredToken || suppliedBytes.length !== configuredBytes.length || !timingSafeEqual(suppliedBytes, configuredBytes)) {
    throw new AppError(403, "Lien de configuration invalide ou expiré.", "ADMIN_SETUP_INVALID");
  }

  const body = z.object({ email: z.string().email(), password: z.string().min(12) }).parse(req.body);
  const email = body.email.trim().toLowerCase();
  if (!isConfiguredAdminEmail(email)) {
    throw new AppError(403, "Cette adresse n’est pas autorisée comme administrateur.", "ADMIN_SETUP_EMAIL_NOT_ALLOWED");
  }

  const tokenHash = createHash("sha256").update(configuredToken).digest("hex");
  const passwordHash = await bcrypt.hash(body.password, 12);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const claim = await client.query(
      `INSERT INTO admin_bootstrap_claims (token_hash) VALUES ($1)
       ON CONFLICT (token_hash) DO NOTHING RETURNING token_hash`,
      [tokenHash],
    );
    if (!claim.rowCount) throw new AppError(410, "Ce lien de configuration a déjà été utilisé.", "ADMIN_SETUP_ALREADY_USED");

    const existing = await client.query(
      `SELECT id FROM users WHERE lower(email) = $1 FOR UPDATE`,
      [email],
    );
    if (existing.rows.length > 1) {
      throw new AppError(409, "Plusieurs comptes utilisent cette adresse; contactez l’administrateur de la base.", "ADMIN_SETUP_AMBIGUOUS_ACCOUNT");
    }

    if (existing.rows[0]) {
      await client.query(`UPDATE users SET password_hash = $1, role = 'admin' WHERE id = $2`, [passwordHash, existing.rows[0].id]);
    } else {
      const tenantName = `CustomifyPro Admin (${email.split("@")[0]})`;
      const tenantSlug = `platform-admin-${randomBytes(6).toString("hex")}`;
      const tenant = await client.query(
        `INSERT INTO tenants (name, slug, plan, monthly_order_quota)
         VALUES ($1, $2, 'starter', 300) RETURNING id`,
        [tenantName, tenantSlug],
      );
      await client.query(
        `INSERT INTO users (tenant_id, email, password_hash, role)
         VALUES ($1, $2, $3, 'admin')`,
        [tenant.rows[0].id, email, passwordHash],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  res.json({ ok: true });
});

authRouter.post("/register", async (req, res) => {
  const body = RegisterSchema.parse(req.body);
  if (!env.SMTP_USER || !env.SMTP_APP_PASSWORD || !env.EMAIL_FROM) throw new AppError(503, "Account email is temporarily unavailable.", "EMAIL_UNAVAILABLE");
  if (isConfiguredAdminEmail(body.email)) {
    throw new AppError(403, "Cette adresse est réservée à un compte administrateur configuré.", "ADMIN_ACCOUNT_RESERVED");
  }
  const slug = `${slugify(body.tenantName) || "shop"}-${randomBytes(4).toString("hex")}`;
  const passwordHash = await bcrypt.hash(body.password, 12);
  const settings = await getPlatformSettings();
  const starterQuota = settings.plans.find((plan) => plan.id === "starter")?.orderQuota ?? 300;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [body.email.toLowerCase()]);
    const existingEmail = await client.query("SELECT 1 FROM users WHERE lower(email)=$1 LIMIT 1", [body.email.toLowerCase()]);
    if (existingEmail.rows.length) throw new AppError(409, "An account already uses this email.", "CONFLICT");
    const tenant = await client.query(
      `INSERT INTO tenants (name, slug, plan, monthly_order_quota)
       VALUES ($1, $2, 'starter', $3)
       RETURNING *`,
      [body.tenantName, slug, starterQuota],
    );
    const user = await client.query(
      `INSERT INTO users (tenant_id, email, password_hash, role, email_verification_required)
       VALUES ($1, $2, $3, 'owner', true)
       RETURNING id, tenant_id, email, role, created_at`,
      [tenant.rows[0].id, body.email.toLowerCase(), passwordHash],
    );
    await client.query("INSERT INTO studio_trials (tenant_id) VALUES ($1) ON CONFLICT DO NOTHING", [tenant.rows[0].id]);
    const verification = randomBytes(32).toString("base64url");
    await client.query(
      "INSERT INTO email_verification_tokens (user_id, token_hash, expires_at) VALUES ($1,$2,now() + interval '24 hours')",
      [user.rows[0].id, createHash("sha256").update(verification).digest("hex")],
    );
    await client.query("COMMIT");
    await sendAccountEmail(body.email.toLowerCase(), "verify", verification).catch(() => {
      console.error("Verification email delivery failed.");
    });
    res.status(201).json({ verificationRequired: true });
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

authRouter.post("/verify-email", async (req, res) => {
  const { token } = z.object({ token: z.string().min(32).max(128) }).parse(req.body);
  const hash = createHash("sha256").update(token).digest("hex");
  const result = await pool.query(
    `WITH claimed AS (
       DELETE FROM email_verification_tokens WHERE token_hash=$1 AND expires_at > now() RETURNING user_id
     ) UPDATE users SET email_verified_at=now()
       FROM claimed WHERE users.id=claimed.user_id AND users.email_verified_at IS NULL
       RETURNING users.email`, [hash],
  );
  if (!result.rows[0]) throw new AppError(400, "This verification link is invalid or expired.", "INVALID_VERIFICATION");
  await sendAccountEmail(result.rows[0].email, "welcome").catch(() => console.error("Welcome email delivery failed."));
  res.json({ ok: true });
});

authRouter.post("/resend-verification", async (req, res) => {
  const { email } = z.object({ email: z.string().email() }).parse(req.body);
  const token = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(token).digest("hex");
  // A fresh token can be issued at most once per minute per account.
  const result = await pool.query(
    `INSERT INTO email_verification_tokens (user_id,token_hash,expires_at)
     SELECT id,$2,now()+interval '24 hours' FROM users
     WHERE email=$1 AND email_verification_required=true AND email_verified_at IS NULL
     ORDER BY created_at LIMIT 1
     ON CONFLICT (user_id) DO UPDATE SET token_hash=EXCLUDED.token_hash, expires_at=EXCLUDED.expires_at
     WHERE email_verification_tokens.expires_at < now()+interval '23 hours 59 minutes'
     RETURNING user_id`, [email.toLowerCase(), hash],
  );
  if (result.rows[0]) await sendAccountEmail(email.toLowerCase(), "verify", token).catch(() => console.error("Verification email delivery failed."));
  res.status(202).json({ ok: true });
});

authRouter.post("/login", async (req, res) => {
  const body = LoginSchema.parse(req.body);
  if (env.TURNSTILE_SECRET_KEY) {
    if (!env.TURNSTILE_SECRET_KEY || !body.turnstileToken) throw new AppError(403, "Complete Cloudflare verification to sign in.", "TURNSTILE_REQUIRED");
    let verified = false;
    try {
      const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST", body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: body.turnstileToken }),
        signal: AbortSignal.timeout(8000),
      });
      const result = await response.json() as { success?: boolean; hostname?: string; action?: string };
      const hosts = env.TURNSTILE_HOSTNAMES.split(",").map(host => host.trim().toLowerCase());
      verified = response.ok && result.success === true && result.action === "login" && hosts.includes((result.hostname ?? "").toLowerCase());
    } catch { /* Verification must fail closed if Cloudflare is unavailable. */ }
    if (!verified) throw new AppError(403, "Cloudflare verification expired or failed. Please retry.", "TURNSTILE_INVALID");
  }
  const result = await pool.query(
    `SELECT u.id, u.tenant_id, u.email, u.role, u.password_hash, u.email_verified_at, u.email_verification_required, t.slug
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
  if (user.email_verification_required && !user.email_verified_at) {
    throw new AppError(403, "Verify your email before signing in.", "EMAIL_NOT_VERIFIED");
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
    password: z.string().min(12).regex(/[a-z]/).regex(/[A-Z]/).regex(/\d/).regex(/[^A-Za-z0-9]/),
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
