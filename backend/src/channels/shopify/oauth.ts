import { env } from "../../env.js";
import { AppError } from "../../errors.js";
import { pool } from "../../db/pool.js";

export type OAuthState = {
  tenantId: string;
  shop: string;
};

export function encodeOAuthState(tenantId: string, shop: string) {
  return Buffer.from(JSON.stringify({ tenantId, shop })).toString("base64url");
}

export function decodeOAuthState(state: string): OAuthState {
  try {
    const parsed = JSON.parse(Buffer.from(state, "base64url").toString("utf8")) as OAuthState;
    if (!parsed.tenantId || !parsed.shop) {
      throw new Error("invalid");
    }
    return parsed;
  } catch {
    throw new AppError(400, "OAuth state invalide", "INVALID_STATE");
  }
}

export function normalizeShop(shop: string) {
  const trimmed = shop.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (!trimmed.endsWith(".myshopify.com") && !trimmed.includes(".")) {
    return `${trimmed}.myshopify.com`;
  }
  return trimmed;
}

export function buildAuthUrl(tenantId: string, state: string) {
  const decoded = decodeOAuthState(state);
  if (decoded.tenantId !== tenantId) {
    throw new AppError(400, "OAuth state / tenant mismatch", "INVALID_STATE");
  }
  const shop = normalizeShop(decoded.shop);
  const redirectUri = `${env.PUBLIC_URL}/v1/channels/shopify/callback`;
  const params = new URLSearchParams({
    client_id: env.SHOPIFY_API_KEY,
    scope: env.SHOPIFY_SCOPES,
    redirect_uri: redirectUri,
    state,
  });
  return `https://${shop}/admin/oauth/authorize?${params.toString()}`;
}

export async function handleCallback(code: string, tenantId: string) {
  const pending = await pool.query(
    `SELECT credentials FROM channel_connections
     WHERE tenant_id = $1 AND channel = 'shopify'`,
    [tenantId],
  );
  const credentials = (pending.rows[0]?.credentials ?? {}) as { shop?: string };
  const shop = credentials.shop ? normalizeShop(credentials.shop) : "";
  if (!shop) {
    throw new AppError(400, "Boutique Shopify inconnue pour ce tenant", "SHOP_REQUIRED");
  }

  const response = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env.SHOPIFY_API_KEY,
      client_secret: env.SHOPIFY_API_SECRET,
      code,
    }),
  });
  if (!response.ok) {
    throw new AppError(400, "Échange OAuth Shopify impossible", "OAUTH_FAILED");
  }
  const body = (await response.json()) as { access_token?: string; scope?: string };
  if (!body.access_token) {
    throw new AppError(400, "Token Shopify manquant", "OAUTH_FAILED");
  }
  return {
    credentials: {
      shop,
      accessToken: body.access_token,
      scope: body.scope ?? env.SHOPIFY_SCOPES,
    } satisfies Record<string, unknown>,
    shop,
  };
}
