import { randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../../env.js";
import { AppError } from "../../errors.js";
import { pool } from "../../db/pool.js";
import { callTikTokShopApi } from "./client.js";
import { syncRecentTikTokOrders } from "./sync.js";
import { decryptCredentials, encryptCredentials } from "../../services/credentials.js";
import { tokenExpiresAt } from "./expiry.js";

export type TikTokOAuthState = { tenantId: string; purpose: "tiktok-shop-oauth"; nonce: string };
export type TikTokShop = { id: string; name: string; cipher: string; region?: string };
export type TikTokCredentials = {
  accessToken: string;
  refreshToken: string;
  openId: string;
  userType: number;
  grantedScopes: string[];
  accessTokenExpiresAt: number;
  refreshTokenExpiresAt: number;
  shops: TikTokShop[];
  importedOrders?: number;
};

export function encodeTikTokOAuthState(tenantId: string) {
  return jwt.sign(
    { tenantId, purpose: "tiktok-shop-oauth", nonce: randomBytes(32).toString("base64url") },
    env.JWT_SECRET,
    { expiresIn: "10m" },
  );
}

export function decodeTikTokOAuthState(state: string): TikTokOAuthState {
  try {
    const payload = jwt.verify(state, env.JWT_SECRET) as Partial<TikTokOAuthState>;
    if (payload.purpose !== "tiktok-shop-oauth" || !payload.tenantId || !payload.nonce) throw new Error("invalid state");
    return payload as TikTokOAuthState;
  } catch {
    throw new AppError(400, "État OAuth TikTok Shop invalide ou expiré", "TIKTOK_INVALID_STATE");
  }
}

export function buildTikTokAuthUrl(_tenantId: string, state: string) {
  if (!env.TIKTOK_SHOP_APP_KEY || !env.TIKTOK_SHOP_APP_SECRET || !env.TIKTOK_SHOP_AUTH_URL) {
    throw new AppError(503, "Les identifiants et le lien d’autorisation TikTok Shop ne sont pas configurés", "TIKTOK_NOT_CONFIGURED");
  }
  let publicUrl: URL;
  try {
    publicUrl = new URL(env.PUBLIC_URL);
  } catch {
    throw new AppError(503, "L’URL publique de l’API TikTok Shop est invalide", "TIKTOK_PUBLIC_URL_INVALID");
  }
  if (publicUrl.protocol !== "https:") {
    throw new AppError(503, "L’URL publique de l’API doit utiliser HTTPS pour TikTok Shop", "TIKTOK_PUBLIC_URL_REQUIRED");
  }
  let authorizationUrl: URL;
  try {
    authorizationUrl = new URL(env.TIKTOK_SHOP_AUTH_URL);
  } catch {
    throw new AppError(503, "Le lien d’autorisation TikTok Shop est invalide", "TIKTOK_AUTH_URL_INVALID");
  }
  if (
    authorizationUrl.protocol !== "https:" ||
    !/^services\.[a-z0-9-]+\.tiktokshop\.com$/i.test(authorizationUrl.hostname) ||
    authorizationUrl.pathname !== "/open/authorize" ||
    !authorizationUrl.searchParams.get("service_id")
  ) {
    throw new AppError(503, "Utilisez le lien Seller Authorization officiel copié depuis Partner Center", "TIKTOK_AUTH_URL_INVALID");
  }
  authorizationUrl.searchParams.set("state", state);
  return authorizationUrl.toString();
}

export async function handleTikTokCallback(code: string, tenantId: string) {
  assertTikTokConfigured();
  const tokenUrl = new URL("https://auth.tiktok-shops.com/api/v2/token/get");
  tokenUrl.search = new URLSearchParams({
    app_key: env.TIKTOK_SHOP_APP_KEY,
    app_secret: env.TIKTOK_SHOP_APP_SECRET,
    auth_code: code,
    grant_type: "authorized_code",
  }).toString();
  const tokenResponse = await fetch(tokenUrl, { signal: AbortSignal.timeout(15000) });
  if (!tokenResponse.ok) throw new AppError(502, "TikTok Shop n’a pas pu échanger le code d’autorisation", "TIKTOK_TOKEN_EXCHANGE_FAILED");
  const tokenResult = (await tokenResponse.json()) as TikTokTokenResponse;
  const token = tokenResult.data;
  if (tokenResult.code !== 0 || !token?.access_token || !token.refresh_token || !token.open_id || Number(token.user_type) !== 0) {
    throw new AppError(502, tokenResult.message || "TikTok Shop n’a pas renvoyé un jeton vendeur valide", "TIKTOK_TOKEN_EXCHANGE_FAILED");
  }

  let credentials: TikTokCredentials = {
    accessToken: token.access_token,
    refreshToken: token.refresh_token,
    openId: token.open_id,
    userType: Number(token.user_type),
    grantedScopes: normalizeScopes(token.granted_scopes),
    accessTokenExpiresAt: tokenExpiresAt(Number(token.access_token_expire_in ?? 0)),
    refreshTokenExpiresAt: tokenExpiresAt(Number(token.refresh_token_expire_in ?? 0)),
    shops: [],
  };

  assertRequiredScopes(credentials.grantedScopes);

  const shopResult = await callTikTokShopApi<TikTokEnvelope<{ shops?: Array<{ id: string; name: string; cipher: string; region?: string }> }>>({
    path: "/authorization/202309/shops",
    accessToken: credentials.accessToken,
  });
  credentials.shops = (shopResult.data?.shops ?? [])
    .filter((shop) => shop.cipher)
    .map((shop) => ({ id: String(shop.id), name: String(shop.name || shop.id), cipher: shop.cipher, region: shop.region }));
  if (!credentials.shops.length) {
    throw new AppError(502, "Aucune boutique TikTok Shop autorisée n’a été trouvée", "TIKTOK_SHOP_NOT_FOUND");
  }

  // Save fresh credentials on the pending connection before subscribing, so the first
  // webhook can be authenticated and resolved while the OAuth redirect is finishing.
  await pool.query(
    `UPDATE channel_connections SET credentials = $1::jsonb WHERE tenant_id = $2 AND channel = 'tiktok' AND status = 'pending'`,
    [JSON.stringify(encryptCredentials(credentials)), tenantId],
  );

  const warnings = await registerTikTokOrderWebhooks(credentials);

  let importedOrders = 0;
  try {
    importedOrders = await syncRecentTikTokOrders(tenantId, credentials);
  } catch {
    warnings.push("La boutique est connectée, mais l’import initial des commandes a échoué. Relancez la synchronisation depuis Intégrations.");
  }
  credentials.importedOrders = importedOrders;
  return {
    credentials: credentials as unknown as Record<string, unknown>,
    shop: credentials.shops[0].name,
    importedOrders,
    warnings,
  };
}

export async function registerTikTokOrderWebhooks(credentials: TikTokCredentials) {
  const warnings: string[] = [];
  const callbackUrl = `${env.PUBLIC_URL.replace(/\/$/, "")}/v1/webhooks/tiktok`;
  for (const shop of credentials.shops) {
    try {
      await callTikTokShopApi<TikTokEnvelope<unknown>>({
        path: "/event/202309/webhooks",
        method: "PUT",
        accessToken: credentials.accessToken,
        query: { shop_cipher: shop.cipher },
        body: { address: callbackUrl, event_type: "ORDER_STATUS_CHANGE" },
      });
    } catch {
      warnings.push(`L’activation du webhook de commandes a échoué pour ${shop.name}. Vérifiez sa configuration TikTok Shop; la synchronisation manuelle reste disponible.`);
    }
  }
  return warnings;
}

export async function getFreshTikTokCredentials(tenantId: string): Promise<TikTokCredentials> {
  const result = await pool.query(
    `SELECT credentials FROM channel_connections WHERE tenant_id = $1 AND channel = 'tiktok' AND status IN ('connected', 'pending')`,
    [tenantId],
  );
  const credentials = result.rows[0] ? decryptCredentials<TikTokCredentials>(result.rows[0].credentials) : undefined;
  if (!credentials?.accessToken || !credentials.refreshToken) {
    throw new AppError(409, "La connexion TikTok Shop doit être réautorisée", "TIKTOK_REAUTH_REQUIRED");
  }
  // Legacy records may have added a Unix timestamp to the current time.
  // Refresh implausibly distant expirations instead of trusting them.
  if (credentials.accessTokenExpiresAt > Date.now() + 60_000 &&
      credentials.accessTokenExpiresAt < Date.now() + 366 * 86400_000) return credentials;
  if (credentials.refreshTokenExpiresAt && credentials.refreshTokenExpiresAt <= Date.now()) {
    throw new AppError(409, "Le jeton de renouvellement TikTok Shop a expiré; reconnectez la boutique", "TIKTOK_REAUTH_REQUIRED");
  }

  const refreshUrl = new URL("https://auth.tiktok-shops.com/api/v2/token/refresh");
  refreshUrl.search = new URLSearchParams({
    app_key: env.TIKTOK_SHOP_APP_KEY,
    app_secret: env.TIKTOK_SHOP_APP_SECRET,
    refresh_token: credentials.refreshToken,
    grant_type: "refresh_token",
  }).toString();
  const response = await fetch(refreshUrl, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new AppError(502, "Le jeton TikTok Shop n’a pas pu être renouvelé", "TIKTOK_TOKEN_REFRESH_FAILED");
  const resultBody = (await response.json()) as TikTokTokenResponse;
  const refreshed = resultBody.data;
  if (resultBody.code !== 0 || !refreshed?.access_token || !refreshed.refresh_token) {
    throw new AppError(409, "La connexion TikTok Shop doit être réautorisée", "TIKTOK_REAUTH_REQUIRED");
  }
  const next: TikTokCredentials = {
    ...credentials,
    accessToken: refreshed.access_token,
    refreshToken: refreshed.refresh_token,
    openId: refreshed.open_id || credentials.openId,
    userType: Number(refreshed.user_type ?? credentials.userType),
    grantedScopes: normalizeScopes(refreshed.granted_scopes ?? credentials.grantedScopes),
    accessTokenExpiresAt: tokenExpiresAt(Number(refreshed.access_token_expire_in ?? 0)),
    refreshTokenExpiresAt: tokenExpiresAt(Number(refreshed.refresh_token_expire_in ?? 0)),
  };
  if (next.userType !== 0) throw new AppError(409, "TikTok Shop a renvoyé un type de jeton inattendu", "TIKTOK_REAUTH_REQUIRED");
  await pool.query(
    `UPDATE channel_connections SET credentials = $1::jsonb WHERE tenant_id = $2 AND channel = 'tiktok' AND status IN ('connected', 'pending')`,
    [JSON.stringify(encryptCredentials(next)), tenantId],
  );
  return next;
}

export async function removeTikTokOrderWebhooks(credentials: TikTokCredentials) {
  for (const shop of credentials.shops ?? []) {
    await callTikTokShopApi<TikTokEnvelope<unknown>>({
      path: "/event/202309/webhooks",
      method: "DELETE",
      accessToken: credentials.accessToken,
      query: { shop_cipher: shop.cipher },
      body: { event_type: "ORDER_STATUS_CHANGE" },
    });
  }
}

function assertTikTokConfigured() {
  if (!env.TIKTOK_SHOP_APP_KEY || !env.TIKTOK_SHOP_APP_SECRET) {
    throw new AppError(503, "Les identifiants TikTok Shop ne sont pas configurés", "TIKTOK_NOT_CONFIGURED");
  }
}

function normalizeScopes(scopes: string[] | string | undefined): string[] {
  if (Array.isArray(scopes)) return scopes.map(String);
  return typeof scopes === "string" ? scopes.split(/[ ,]+/).filter(Boolean) : [];
}

function assertRequiredScopes(grantedScopes: string[]) {
  if (!grantedScopes.length) return; // Some token responses omit this informational field.
  const granted = new Set(grantedScopes.map((scope) => scope.trim().toLowerCase()));
  const required = ["seller.authorization.info", "seller.order.info"];
  const missing = required.filter((scope) => !granted.has(scope));
  if (missing.length) {
    throw new AppError(
      403,
      `TikTok Shop n’a pas accordé les autorisations requises (${missing.join(", ")}). Réautorisez la boutique après avoir activé les scopes dans Partner Center.`,
      "TIKTOK_REQUIRED_SCOPES_MISSING",
    );
  }
}

type TikTokTokenResponse = {
  code?: number;
  message?: string;
  data?: {
    access_token?: string;
    refresh_token?: string;
    open_id?: string;
    user_type?: number | string;
    granted_scopes?: string[] | string;
    access_token_expire_in?: number;
    refresh_token_expire_in?: number;
  };
};

type TikTokEnvelope<T> = { code?: number; message?: string; data?: T };
