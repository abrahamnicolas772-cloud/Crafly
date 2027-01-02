import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import { pool } from "../../db/pool.js";
import { env } from "../../env.js";
import { AppError } from "../../errors.js";
import { decryptCredentials, encryptCredentials } from "../../services/credentials.js";

const TOKEN_URL = "https://api.etsy.com/v3/public/oauth/token";
const API_ROOT = "https://api.etsy.com/v3/application";
const SCOPES = ["shops_r", "transactions_r"];

export type EtsyCredentials = {
  userId: string;
  shopId: string;
  shopName: string;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
};

export function createEtsyAuthorization(tenantId: string) {
  assertConfigured();
  const verifier = randomBytes(48).toString("base64url");
  const state = jwt.sign(
    { tenantId, purpose: "etsy-oauth", nonce: randomBytes(24).toString("base64url") },
    env.JWT_SECRET,
    { expiresIn: "10m" },
  );
  return { url: buildEtsyAuthorizationUrl(state, verifier), state, verifier };
}

export function buildEtsyAuthorizationUrl(state: string, verifier: string) {
  assertConfigured();
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const redirectUri = etsyRedirectUri();
  if (new URL(redirectUri).protocol !== "https:") {
    throw new AppError(503, "L’URL de retour Etsy doit être publique et en HTTPS.", "ETSY_HTTPS_CALLBACK_REQUIRED");
  }
  const url = new URL("https://www.etsy.com/oauth/connect");
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: env.ETSY_API_KEY,
    redirect_uri: redirectUri,
    scope: SCOPES.join(" "),
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();
  return url.toString();
}

export function decodeEtsyState(state: string): { tenantId: string; purpose: "etsy-oauth"; nonce: string } {
  try {
    const payload = jwt.verify(state, env.JWT_SECRET) as { tenantId?: string; purpose?: string; nonce?: string };
    if (!payload.tenantId || payload.purpose !== "etsy-oauth" || !payload.nonce) throw new Error("invalid state");
    return payload as { tenantId: string; purpose: "etsy-oauth"; nonce: string };
  } catch {
    throw new AppError(400, "État OAuth Etsy invalide ou expiré.", "ETSY_INVALID_STATE");
  }
}

export async function handleEtsyCallback(code: string, tenantId: string, verifier: string) {
  assertConfigured();
  const token = await tokenRequest({
    grant_type: "authorization_code",
    client_id: env.ETSY_API_KEY,
    redirect_uri: etsyRedirectUri(),
    code,
    code_verifier: verifier,
  });
  const userId = token.access_token.split(".")[0];
  if (!userId || !token.refresh_token) throw new AppError(502, "Etsy n’a pas renvoyé les jetons attendus.", "ETSY_TOKEN_MISSING");
  const profile = await etsyRequest<{ shop_id?: number; shop_name?: string }>(`users/${encodeURIComponent(userId)}/shops`, token.access_token);
  const shops = (profile as unknown as { results?: Array<{ shop_id?: number; shop_name?: string }> }).results ?? [];
  const shop = shops.find((entry) => entry.shop_id);
  if (!shop?.shop_id) throw new AppError(409, "Aucune boutique Etsy active n’a été trouvée pour ce compte.", "ETSY_SHOP_NOT_FOUND");
  return {
    shop: `Etsy · ${shop.shop_name || shop.shop_id}`,
    credentials: {
      userId,
      shopId: String(shop.shop_id),
      shopName: shop.shop_name || String(shop.shop_id),
      accessToken: token.access_token,
      refreshToken: token.refresh_token,
      accessTokenExpiresAt: Date.now() + Number(token.expires_in ?? 3600) * 1000,
    } satisfies EtsyCredentials,
  };
}

export async function getFreshEtsyCredentials(tenantId: string): Promise<EtsyCredentials> {
  const row = (await pool.query(
    "SELECT credentials FROM channel_connections WHERE tenant_id=$1 AND channel='etsy' AND status='connected' LIMIT 1",
    [tenantId],
  )).rows[0];
  const credentials = row ? decryptCredentials<EtsyCredentials>(row.credentials) : undefined;
  if (!credentials?.userId || !credentials.shopId || !credentials.accessToken || !credentials.refreshToken) {
    throw new AppError(409, "La connexion Etsy doit être réautorisée.", "ETSY_REAUTH_REQUIRED");
  }
  if (credentials.accessTokenExpiresAt > Date.now() + 60_000) return credentials;
  const token = await tokenRequest({
    grant_type: "refresh_token",
    client_id: env.ETSY_API_KEY,
    refresh_token: credentials.refreshToken,
  });
  const refreshed: EtsyCredentials = {
    ...credentials,
    accessToken: token.access_token,
    refreshToken: token.refresh_token || credentials.refreshToken,
    accessTokenExpiresAt: Date.now() + Number(token.expires_in ?? 3600) * 1000,
  };
  await pool.query(
    "UPDATE channel_connections SET credentials=$1::jsonb WHERE tenant_id=$2 AND channel='etsy' AND status='connected'",
    [JSON.stringify(encryptCredentials(refreshed)), tenantId],
  );
  return refreshed;
}

export async function etsyRequest<T>(path: string, accessToken: string, query?: URLSearchParams): Promise<T> {
  assertConfigured();
  const url = new URL(`${API_ROOT}/${path}`);
  if (query) url.search = query.toString();
  const response = await fetch(url, {
    headers: { "x-api-key": `${env.ETSY_API_KEY}:${env.ETSY_SHARED_SECRET}`, Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new AppError(502, "Etsy n’a pas pu renvoyer les données de la boutique. Vérifiez les autorisations de l’application.", "ETSY_API_REQUEST_FAILED");
  return payload as T;
}

function assertConfigured() {
  if (!env.ETSY_API_KEY || !env.ETSY_SHARED_SECRET) {
    throw new AppError(503, "Les identifiants de l’application Etsy ne sont pas configurés sur l’API.", "ETSY_NOT_CONFIGURED");
  }
}

function etsyRedirectUri() {
  return env.ETSY_REDIRECT_URI.trim() || `${env.PUBLIC_URL.replace(/\/$/, "")}/v1/channels/etsy/callback`;
}

async function tokenRequest(body: Record<string, string>) {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams(body),
    signal: AbortSignal.timeout(15_000),
  });
  const payload = await response.json().catch(() => ({})) as { access_token?: string; refresh_token?: string; expires_in?: number; error?: string };
  if (!response.ok || !payload.access_token) throw new AppError(502, "Etsy pa valide koneksyon an. Verifye app key ak callback URL yo.", "ETSY_TOKEN_REQUEST_FAILED");
  return payload as { access_token: string; refresh_token: string; expires_in?: number };
}
