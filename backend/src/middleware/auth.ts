import { createHash } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { pool } from "../db/pool.js";
import { env } from "../env.js";
import { AppError } from "../errors.js";
import { getTenantAllowedOrigins } from "../services/allowed-origins.js";

export type AuthContext = {
  tenantId: string;
  userId?: string;
  role?: string;
  via: "jwt" | "api_key";
};

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

type JwtPayload = {
  sub: string;
  tenantId: string;
  role: string;
};

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    await attachAuth(req);
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    await attachAuth(req);
    if (!req.auth) {
      throw new AppError(401, "Authentication required", "UNAUTHENTICATED");
    }
    await requireCurrentSubscription(req.auth.tenantId);
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireStaff(req: Request, _res: Response, next: NextFunction) {
  try {
    await attachAuth(req);
    if (!req.auth || req.auth.via !== "jwt") {
      throw new AppError(401, "Staff session required", "UNAUTHENTICATED");
    }
    if (!req.originalUrl.startsWith("/v1/billing/") && !req.originalUrl.startsWith("/v1/paypal/") && !req.originalUrl.startsWith("/v1/uploads/render-export")) {
      await requireCurrentSubscription(req.auth.tenantId);
    }
    next();
  } catch (error) {
    next(error);
  }
}

async function requireCurrentSubscription(tenantId: string) {
  const subscription = await pool.query(`SELECT status FROM tenant_subscriptions WHERE tenant_id=$1`, [tenantId]);
  if (subscription.rows[0] && !["active", "trialing"].includes(subscription.rows[0].status))
    throw new AppError(402, "Your subscription requires attention. Open billing settings.", "SUBSCRIPTION_INACTIVE");
  const paypal = await pool.query("SELECT status FROM paypal_subscriptions WHERE tenant_id=$1", [tenantId]);
  if (paypal.rows[0] && !["ACTIVE", "APPROVAL_PENDING", "CANCELLED", "EXPIRED"].includes(paypal.rows[0].status))
    throw new AppError(402, "Your PayPal subscription requires attention.", "SUBSCRIPTION_INACTIVE");
}

export async function requirePaidPlan(req: Request, _res: Response, next: NextFunction) {
  try {
    if (!req.auth) throw new AppError(401, "Sign in required.", "UNAUTHENTICATED");
    if (req.auth.role === "admin" && req.auth.via === "jwt") { next(); return; }
    const result = await pool.query(
      `SELECT 1 FROM tenant_subscriptions WHERE tenant_id=$1 AND status IN ('active','trialing')
       UNION ALL SELECT 1 FROM paypal_subscriptions WHERE tenant_id=$1 AND status='ACTIVE' LIMIT 1`,
      [req.auth.tenantId],
    );
    if (!result.rows.length) throw new AppError(402, "An active subscription is required.", "PLAN_REQUIRED");
    next();
  } catch (error) { next(error); }
}

export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  try {
    await attachAuth(req);
    if (!req.auth || req.auth.via !== "jwt") {
      throw new AppError(401, "Admin session required", "UNAUTHENTICATED");
    }
    if (req.auth.role !== "admin") {
      throw new AppError(403, "Admin access required", "FORBIDDEN");
    }
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireWidgetOrigin(req: Request, _res: Response, next: NextFunction) {
  try {
    const tenantId = req.auth?.tenantId;
    if (!tenantId || req.query.tenantId !== tenantId) {
      throw new AppError(403, "Identifiant de boutique invalide", "WIDGET_TENANT_MISMATCH");
    }
    const origin = req.header("origin");
    if (origin && !(await getTenantAllowedOrigins(tenantId)).has(origin)) {
      throw new AppError(403, "Ce domaine n’est pas autorisé pour ce widget", "WIDGET_ORIGIN_NOT_ALLOWED");
    }
    next();
  } catch (error) {
    next(error);
  }
}

async function attachAuth(req: Request) {
  const header = req.header("authorization");
  const apiKey = req.header("x-api-key");

  if (header?.startsWith("Bearer ")) {
    const token = header.slice(7);
    let payload: JwtPayload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    } catch {
      throw new AppError(401, "Invalid token", "INVALID_TOKEN");
    }
    req.auth = {
      tenantId: payload.tenantId,
      userId: payload.sub,
      role: payload.role,
      via: "jwt",
    };
    return;
  }

  if (apiKey) {
    const keyHash = createHash("sha256").update(apiKey).digest("hex");
    const result = await pool.query(
      `SELECT id, tenant_id FROM api_keys
       WHERE key_hash = $1 AND revoked_at IS NULL`,
      [keyHash],
    );
    const row = result.rows[0] as { id: string; tenant_id: string } | undefined;
    if (!row) {
      throw new AppError(401, "Invalid API key", "INVALID_API_KEY");
    }
    await pool.query(`UPDATE api_keys SET last_used_at = now() WHERE id = $1`, [row.id]);
    req.auth = { tenantId: row.tenant_id, via: "api_key" };
  }
}
