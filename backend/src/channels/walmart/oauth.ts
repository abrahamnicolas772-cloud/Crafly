import { randomBytes, randomUUID } from "node:crypto";
import { decryptCredentials, encryptCredentials } from "../../services/credentials.js";
import jwt from "jsonwebtoken";
import { pool } from "../../db/pool.js";
import { env } from "../../env.js";
import { AppError } from "../../errors.js";

const TOKEN_URL = "https://marketplace.walmartapis.com/v3/token";

export type WalmartOAuthState = { tenantId: string; purpose: "walmart-oauth"; nonce: string };
export type WalmartCredentials = {
  sellerId: string;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
  refreshTokenExpiresAt?: number;
  webhookSubscriptionIds?: string[];
};

export function encodeWalmartOAuthState(tenantId: string) {
  return jwt.sign(
    { tenantId, purpose: "walmart-oauth", nonce: randomBytes(24).toString("base64url") },
    env.JWT_SECRET,
    { expiresIn: "10m" },
  );
}

export function decodeWalmartOAuthState(state: string): WalmartOAuthState {
  try {
    const payload = jwt.verify(state, env.JWT_SECRET) as Partial<WalmartOAuthState>;
    if (payload.purpose !== "walmart-oauth" || !payload.tenantId || !payload.nonce) throw new Error("invalid state");
    return payload as WalmartOAuthState;
  } catch {
    throw new AppError(400, "État OAuth Walmart invalide ou expiré", "WALMART_INVALID_STATE");
  }
}

export function buildWalmartAuthUrl(tenantId: string, state: string) {
  assertWalmartConfigured();
  const decoded = decodeWalmartOAuthState(state);
  if (decoded.tenantId !== tenantId) throw new AppError(400, "État OAuth Walmart incorrect", "WALMART_INVALID_STATE");
  const redirectUri = walmartRedirectUri();
  if (new URL(redirectUri).protocol !== "https:") {
    throw new AppError(503, "L’URL de callback Walmart doit être publique, en HTTPS et enregistrée dans le Developer Portal", "WALMART_HTTPS_CALLBACK_REQUIRED");
  }
  let authorizationUrl: URL;
  try {
    authorizationUrl = new URL(env.WALMART_AUTH_URL);
  } catch {
    throw new AppError(503, "L’adresse d’autorisation Walmart est invalide", "WALMART_AUTH_URL_INVALID");
  }
  if (authorizationUrl.protocol !== "https:" || authorizationUrl.hostname !== "login.account.wal-mart.com" || authorizationUrl.pathname !== "/authorize") {
    throw new AppError(503, "Utilisez l’URL officielle d’autorisation Walmart Marketplace", "WALMART_AUTH_URL_INVALID");
  }
  authorizationUrl.search = new URLSearchParams({
    responseType: "code",
    clientId: env.WALMART_CLIENT_ID,
    redirectUri,
    clientType: env.WALMART_MARKET === "us" ? "seller" : `seller-${env.WALMART_MARKET}`,
    nonce: decoded.nonce,
    state,
  }).toString();
  return authorizationUrl.toString();
}

export async function handleWalmartCallback(code: string, tenantId: string, sellerId?: string) {
  if (!sellerId) throw new AppError(400, "Walmart n’a pas renvoyé l’identifiant vendeur", "WALMART_SELLER_ID_REQUIRED");
  const credentials = await requestWalmartToken({ grant_type: "authorization_code", code, redirect_uri: walmartRedirectUri() }, sellerId);
  if (!credentials.refreshToken) throw new AppError(502, "Walmart n’a pas renvoyé de jeton de renouvellement", "WALMART_TOKEN_MISSING");
  try {
    credentials.webhookSubscriptionIds = await registerWalmartOrderWebhook(credentials);
  } catch {
    // Keep OAuth usable when notification setup is unavailable; sellers can still sync manually.
    credentials.webhookSubscriptionIds = [];
  }
  // First manual sync follows connection; the OAuth callback itself remains resilient if order scopes are pending.
  return {
    credentials: credentials as unknown as Record<string, unknown>,
    shop: `Walmart · ${sellerId}`,
    importedOrders: 0,
  };
}

export async function getFreshWalmartCredentials(tenantId: string): Promise<WalmartCredentials> {
  const result = await pool.query(
    `SELECT credentials FROM channel_connections WHERE tenant_id = $1 AND channel = 'walmart' AND status = 'connected' LIMIT 1`,
    [tenantId],
  );
  const credentials = result.rows[0] ? decryptCredentials<WalmartCredentials>(result.rows[0].credentials) : undefined;
  if (!credentials?.sellerId || !credentials.accessToken || !credentials.refreshToken) {
    throw new AppError(409, "La connexion Walmart doit être réautorisée", "WALMART_REAUTH_REQUIRED");
  }
  if (credentials.accessTokenExpiresAt > Date.now() + 60_000) return credentials;
  if (credentials.refreshTokenExpiresAt && credentials.refreshTokenExpiresAt <= Date.now()) {
    throw new AppError(409, "Le jeton Walmart a expiré; reconnectez la boutique", "WALMART_REAUTH_REQUIRED");
  }
  const next = await requestWalmartToken({ grant_type: "refresh_token", refresh_token: credentials.refreshToken }, credentials.sellerId);
  const refreshed = {
    ...credentials,
    ...next,
    sellerId: credentials.sellerId,
    refreshToken: next.refreshToken || credentials.refreshToken,
    refreshTokenExpiresAt: next.refreshTokenExpiresAt ?? credentials.refreshTokenExpiresAt,
  };
  await pool.query(
    `UPDATE channel_connections SET credentials = $1::jsonb WHERE tenant_id = $2 AND channel = 'walmart' AND status = 'connected'`,
    [JSON.stringify(encryptCredentials(refreshed)), tenantId],
  );
  return refreshed;
}

export async function removeWalmartOrderWebhooks(credentials: WalmartCredentials) {
  const access = credentials.accessTokenExpiresAt > Date.now() + 60_000
    ? credentials
    : await requestWalmartToken({ grant_type: "refresh_token", refresh_token: credentials.refreshToken }, credentials.sellerId);
  for (const subscriptionId of credentials.webhookSubscriptionIds ?? []) {
    const headers: Record<string, string> = {
      "WM_SEC.ACCESS_TOKEN": access.accessToken,
      "WM_QOS.CORRELATION_ID": randomUUID(),
      "WM_SVC.NAME": "Walmart Marketplace",
      "WM_MARKET": env.WALMART_MARKET,
    };
    if (env.WALMART_CONSUMER_CHANNEL_TYPE) headers["WM_CONSUMER.CHANNEL.TYPE"] = env.WALMART_CONSUMER_CHANNEL_TYPE;
    const response = await fetch(`https://marketplace.walmartapis.com/v3/webhooks/subscriptions/${encodeURIComponent(subscriptionId)}`, {
      method: "DELETE",
      headers,
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok && response.status !== 404) {
      throw new AppError(502, "Walmart n’a pas pu supprimer l’abonnement aux commandes", "WALMART_WEBHOOK_DELETE_FAILED");
    }
  }
}

function assertWalmartConfigured() {
  if (!env.WALMART_CLIENT_ID || !env.WALMART_CLIENT_SECRET) {
    throw new AppError(503, "Les identifiants de l’application Walmart ne sont pas configurés", "WALMART_NOT_CONFIGURED");
  }
}

function walmartRedirectUri() {
  return env.WALMART_REDIRECT_URI.trim() || `${env.PUBLIC_URL.replace(/\/$/, "")}/v1/channels/walmart/callback`;
}

async function registerWalmartOrderWebhook(credentials: WalmartCredentials) {
  const eventUrl = `${env.PUBLIC_URL.replace(/\/$/, "")}/v1/webhooks/walmart`;
  if (new URL(env.PUBLIC_URL).protocol !== "https:") return [];
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "WM_SEC.ACCESS_TOKEN": credentials.accessToken,
    "WM_QOS.CORRELATION_ID": randomUUID(),
    "WM_SVC.NAME": "Walmart Marketplace",
    "WM_MARKET": env.WALMART_MARKET,
  };
  if (env.WALMART_CONSUMER_CHANNEL_TYPE) headers["WM_CONSUMER.CHANNEL.TYPE"] = env.WALMART_CONSUMER_CHANNEL_TYPE;
  const response = await fetch("https://marketplace.walmartapis.com/v3/webhooks/subscriptions", {
    method: "POST",
    headers,
    body: JSON.stringify({ events: [{
      eventType: "ORDER_UPDATES",
      eventVersion: "V1",
      resourceName: "ORDER",
      eventUrl,
      authDetails: { authMethod: "HMAC", authHeaderName: "X-Walmart-Signature" },
    }] }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) return [];
  const payload = await response.json().catch(() => ({})) as { events?: Array<{ subscriptionId?: string }> };
  return (payload.events ?? []).map((event) => event.subscriptionId).filter((id): id is string => Boolean(id));
}

async function requestWalmartToken(body: Record<string, string>, sellerId: string): Promise<WalmartCredentials> {
  assertWalmartConfigured();
  const headers: Record<string, string> = {
    Authorization: `Basic ${Buffer.from(`${env.WALMART_CLIENT_ID}:${env.WALMART_CLIENT_SECRET}`).toString("base64")}`,
    "Content-Type": "application/x-www-form-urlencoded",
    Accept: "application/json",
    "WM_PARTNER.ID": sellerId,
    "WM_MARKET": env.WALMART_MARKET,
    "WM_QOS.CORRELATION_ID": randomUUID(),
    "WM_SVC.NAME": "Walmart Marketplace",
  };
  if (env.WALMART_CONSUMER_CHANNEL_TYPE) headers["WM_CONSUMER.CHANNEL.TYPE"] = env.WALMART_CONSUMER_CHANNEL_TYPE;
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers,
    body: new URLSearchParams(body),
    signal: AbortSignal.timeout(15_000),
  });
  const payload = await response.json().catch(() => ({})) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number | string;
    refresh_token_expires_in?: number | string;
    error_description?: string;
    error?: string;
  };
  if (!response.ok || !payload.access_token) {
    throw new AppError(502, payload.error_description || payload.error || "Walmart n’a pas pu autoriser la boutique", "WALMART_TOKEN_REQUEST_FAILED");
  }
  return {
    sellerId,
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token || "",
    accessTokenExpiresAt: Date.now() + Number(payload.expires_in ?? 900) * 1000,
    refreshTokenExpiresAt: payload.refresh_token_expires_in
      ? Date.now() + Number(payload.refresh_token_expires_in) * 1000
      : Date.now() + 365 * 24 * 60 * 60 * 1000,
  };
}
