import { env } from "../../env.js";
import { AppError } from "../../errors.js";
import { pool } from "../../db/pool.js";
import jwt from "jsonwebtoken";
import { randomBytes } from "node:crypto";
import { syncRecentShopifyOrders } from "./sync.js";
import { decryptCredentials } from "../../services/credentials.js";

export type OAuthState = {
  tenantId: string;
  shop: string;
  nonce?: string;
};

export function encodeOAuthState(tenantId: string, shop: string) {
  return jwt.sign({ tenantId, shop, purpose: "shopify-oauth", nonce: randomBytes(32).toString("base64url") }, env.JWT_SECRET, { expiresIn: "10m" });
}

export function decodeOAuthState(state: string): OAuthState {
  try {
    const parsed = jwt.verify(state, env.JWT_SECRET) as OAuthState & { purpose?: string };
    if (parsed.purpose !== "shopify-oauth") throw new Error("invalid purpose");
    if (!parsed.tenantId || !parsed.shop || !parsed.nonce) {
      throw new Error("invalid");
    }
    return parsed;
  } catch {
    throw new AppError(400, "OAuth state invalide", "INVALID_STATE");
  }
}

export function normalizeShop(shop: string) {
  const trimmed = shop.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
  const normalized = trimmed.includes(".") ? trimmed : `${trimmed}.myshopify.com`;
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(normalized)) {
    throw new AppError(400, "Domaine Shopify invalide", "INVALID_SHOP");
  }
  return normalized;
}

export function buildAuthUrl(tenantId: string, state: string) {
  const decoded = decodeOAuthState(state);
  if (decoded.tenantId !== tenantId) {
    throw new AppError(400, "OAuth state / tenant mismatch", "INVALID_STATE");
  }
  const shop = normalizeShop(decoded.shop);
  if (!env.SHOPIFY_API_KEY || !env.SHOPIFY_API_SECRET || env.SHOPIFY_API_SECRET === "dev-shopify-secret") {
    throw new AppError(503, "Les identifiants Shopify ne sont pas configurés sur le serveur", "SHOPIFY_NOT_CONFIGURED");
  }
  if (new URL(env.PUBLIC_URL).protocol !== "https:") {
    throw new AppError(503, "L’URL publique de l’API doit être accessible en HTTPS pour Shopify", "SHOPIFY_PUBLIC_URL_REQUIRED");
  }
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
  const credentials = decryptCredentials<{ shop?: string }>(pending.rows[0]?.credentials ?? {});
  const shop = credentials.shop ? normalizeShop(credentials.shop) : "";
  if (!shop) {
    throw new AppError(400, "Boutique Shopify inconnue pour ce tenant", "SHOP_REQUIRED");
  }

  const response = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({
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
  const importedOrders = await syncRecentShopifyOrders(shop, body.access_token, tenantId);
  const webhookIds = await registerOrdersWebhooks(shop, body.access_token);
  return {
    credentials: {
      shop,
      accessToken: body.access_token,
      scope: body.scope ?? env.SHOPIFY_SCOPES,
      ordersWebhookIds: webhookIds,
      importedOrders,
    } satisfies Record<string, unknown>,
    shop,
    importedOrders,
  };
}

async function registerOrdersWebhooks(shop: string, accessToken: string) {
  const callbackUrl = `${env.PUBLIC_URL.replace(/\/$/, "")}/v1/webhooks/shopify`;
  const ids: string[] = [];
  try {
    for (const topic of ["ORDERS_CREATE", "ORDERS_UPDATED", "ORDERS_CANCELLED"]) {
      const response = await fetch(`https://${shop}/admin/api/${env.SHOPIFY_API_VERSION}/graphql.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": accessToken },
        body: JSON.stringify({
          query: `mutation RegisterOrdersWebhook($topic: WebhookSubscriptionTopic!, $subscription: WebhookSubscriptionInput!) {
            webhookSubscriptionCreate(topic: $topic, webhookSubscription: $subscription) {
              webhookSubscription { id topic uri }
              userErrors { field message }
            }
          }`,
          variables: { topic, subscription: { uri: callbackUrl } },
        }),
      });
      if (!response.ok) throw new AppError(502, "Shopify a refusé l’enregistrement du webhook de commandes", "WEBHOOK_REGISTRATION_FAILED");
      const result = (await response.json()) as {
        errors?: Array<{ message?: string }>;
        data?: { webhookSubscriptionCreate?: { webhookSubscription?: { id?: string } | null; userErrors?: Array<{ message: string }> } };
      };
      const payload = result.data?.webhookSubscriptionCreate;
      const error = payload?.userErrors?.[0]?.message ?? result.errors?.[0]?.message;
      if (error || !payload?.webhookSubscription?.id) {
        throw new AppError(502, error || "Shopify n’a pas confirmé le webhook de commandes", "WEBHOOK_REGISTRATION_FAILED");
      }
      ids.push(payload.webhookSubscription.id);
    }
  } catch (error) {
    for (const id of ids) {
      try { await removeOrdersWebhook(shop, accessToken, id); } catch { /* best-effort cleanup */ }
    }
    throw error;
  }
  return ids;
}

export async function removeOrdersWebhook(shop: string, accessToken: string, webhookId: string) {
  const response = await fetch(`https://${normalizeShop(shop)}/admin/api/${env.SHOPIFY_API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": accessToken },
    body: JSON.stringify({
      query: `mutation RemoveOrdersWebhook($id: ID!) {
        webhookSubscriptionDelete(id: $id) {
          deletedWebhookSubscriptionId
          userErrors { field message }
        }
      }`,
      variables: { id: webhookId },
    }),
  });
  if (!response.ok) throw new AppError(502, "Shopify n’a pas pu retirer le webhook de commandes", "WEBHOOK_REMOVAL_FAILED");
  const result = (await response.json()) as {
    errors?: Array<{ message?: string }>;
    data?: { webhookSubscriptionDelete?: { deletedWebhookSubscriptionId?: string | null; userErrors?: Array<{ message: string }> } };
  };
  const payload = result.data?.webhookSubscriptionDelete;
  const error = payload?.userErrors?.[0]?.message ?? result.errors?.[0]?.message;
  if (error || !payload?.deletedWebhookSubscriptionId) {
    throw new AppError(502, error || "Shopify n’a pas confirmé le retrait du webhook", "WEBHOOK_REMOVAL_FAILED");
  }
}
