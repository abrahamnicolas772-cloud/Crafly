import { Router, type Request, type Response } from "express";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { CHANNEL_IDS, getChannelAdapter } from "../channels/registry.js";
import { claimEvent, persistNormalizedOrder, resolveTenantByShop } from "../channels/shopify/ingest.js";
import { decodeOAuthState, encodeOAuthState, normalizeShop } from "../channels/shopify/oauth.js";
import { syncRecentShopifyOrders } from "../channels/shopify/sync.js";
import { decodeTikTokOAuthState, encodeTikTokOAuthState, getFreshTikTokCredentials, registerTikTokOrderWebhooks } from "../channels/tiktok/oauth.js";
import { syncRecentTikTokOrders } from "../channels/tiktok/sync.js";
import { readTikTokProducts } from "../channels/tiktok/products.js";
import { decodeWalmartOAuthState, encodeWalmartOAuthState, getFreshWalmartCredentials } from "../channels/walmart/oauth.js";
import { syncRecentWalmartOrders } from "../channels/walmart/sync.js";
import { createEtsyAuthorization, decodeEtsyState, getFreshEtsyCredentials } from "../channels/etsy/oauth.js";
import { syncRecentEtsyOrders } from "../channels/etsy/sync.js";
import type { EtsyCredentials } from "../channels/etsy/oauth.js";
import { tikTokWebhookHandler } from "../channels/tiktok/webhook.js";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { routeParam } from "../http.js";
import { requireAuth, requireStaff, requirePaidPlan } from "../middleware/auth.js";
import { env } from "../env.js";
import { decryptCredentials, encryptCredentials } from "../services/credentials.js";

export const channelsRouter = Router();
export { tikTokWebhookHandler };

const ChannelParam = z.enum(["shopify", "tiktok", "walmart", "etsy"]);
const ConnectBody = z.object({
  shop: z.string().min(3).optional(),
});

async function assertPlanAllowsChannel(tenantId: string, channel: z.infer<typeof ChannelParam>) {
  const tenant = await pool.query(`SELECT plan FROM tenants WHERE id = $1 LIMIT 1`, [tenantId]);
  const plan = tenant.rows[0]?.plan as string | undefined;
  if (!plan) throw new AppError(404, "Compte marchand introuvable", "TENANT_NOT_FOUND");

  if (plan === "starter" && channel !== "shopify") {
    throw new AppError(403, "Le plan Starter inclut Shopify uniquement. Passez à Pro pour choisir un autre canal.", "PLAN_CHANNEL_NOT_INCLUDED");
  }
  if (plan === "pro") {
    const active = await pool.query(
      `SELECT channel FROM channel_connections
       WHERE tenant_id = $1 AND status IN ('connected', 'pending') AND channel <> $2
       LIMIT 1`,
      [tenantId, channel],
    );
    if (active.rows.length) {
      throw new AppError(403, "Le plan Pro autorise un seul canal. Déconnectez le canal actuel avant d’en choisir un autre.", "PLAN_CHANNEL_LIMIT");
    }
  }
  if (plan !== "starter" && plan !== "pro" && plan !== "scale") {
    throw new AppError(403, "Le plan de ce compte ne permet pas de connecter un canal.", "PLAN_INVALID");
  }
}

channelsRouter.get("/", requireAuth, requirePaidPlan, async (req, res) => {
  const tenantId = req.auth!.tenantId;
  const [rows, tenant] = await Promise.all([pool.query(
    `SELECT id, channel, status, connected_at, last_synced_at, credentials
     FROM channel_connections WHERE tenant_id = $1`,
    [tenantId],
  ), pool.query(`SELECT plan FROM tenants WHERE id = $1 LIMIT 1`, [tenantId])]);
  const byChannel = new Map(rows.rows.map((row) => [row.channel as string, row]));
  res.json({
    plan: tenant.rows[0]?.plan ?? "starter",
    data: CHANNEL_IDS.map((id) => {
      const row = byChannel.get(id);
      return {
        id,
        configured: id !== "etsy" || Boolean(env.ETSY_API_KEY && env.ETSY_SHARED_SECRET),
        status: (row?.status as string | undefined) ?? "disconnected",
        connectedAt: row?.connected_at ?? null,
        lastSyncedAt: row?.last_synced_at ?? null,
        shop: (() => {
          const credentials = decryptCredentials<{ shop?: string; shops?: Array<{ name?: string }> }>(row?.credentials ?? {});
          return credentials.shop ?? credentials.shops?.[0]?.name ?? null;
        })(),
      };
    }),
  });
});

// Read-only diagnostics. Never return tokens, shop ciphers or secret values.
channelsRouter.get("/tiktok/diagnostics", requireStaff, requirePaidPlan, async (req, res) => {
  await assertPlanAllowsChannel(req.auth!.tenantId, "tiktok");
  const row = (await pool.query(
    "SELECT status, credentials, connected_at, last_synced_at FROM channel_connections WHERE tenant_id=$1 AND channel='tiktok'",
    [req.auth!.tenantId],
  )).rows[0];
  const credentials = row ? decryptCredentials<{
    accessToken?: string; refreshToken?: string; shops?: unknown[]; accessTokenExpiresAt?: number;
  }>(row.credentials) : null;
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ configured: Boolean(env.TIKTOK_SHOP_APP_KEY && env.TIKTOK_SHOP_APP_SECRET && env.TIKTOK_SHOP_AUTH_URL),
    status: row?.status ?? "disconnected", shopCount: credentials?.shops?.length ?? 0,
    hasTokens: Boolean(credentials?.accessToken && credentials.refreshToken),
    accessTokenExpiresAt: credentials?.accessTokenExpiresAt ?? null,
    connectedAt: row?.connected_at ?? null, lastSyncedAt: row?.last_synced_at ?? null });
});

channelsRouter.post("/:channel/connect", requireAuth, requirePaidPlan, async (req, res) => {
  const channel = ChannelParam.parse(routeParam(req.params.channel));
  const adapter = getChannelAdapter(channel);
  const tenantId = req.auth!.tenantId;
  await assertPlanAllowsChannel(tenantId, channel);
  const body = ConnectBody.parse(req.body ?? {});
  if (channel === "etsy") {
    const authorization = createEtsyAuthorization(tenantId);
    await pool.query(
      `INSERT INTO channel_connections (tenant_id, channel, status, credentials)
       VALUES ($1, 'etsy', 'pending', $2::jsonb)
       ON CONFLICT (tenant_id, channel) DO UPDATE SET status='pending', credentials=EXCLUDED.credentials`,
      [tenantId, JSON.stringify(encryptCredentials({ state: authorization.state, codeVerifier: authorization.verifier }))],
    );
    res.json({ url: authorization.url });
    return;
  }
  const shop = channel === "shopify" ? normalizeShop(body.shop ?? (typeof req.query.shop === "string" ? req.query.shop : "")) : "";
  if (channel === "shopify" && !shop) {
    throw new AppError(400, "Paramètre shop requis", "SHOP_REQUIRED");
  }
  const state = channel === "shopify"
    ? encodeOAuthState(tenantId, shop)
    : channel === "tiktok"
      ? encodeTikTokOAuthState(tenantId)
      : encodeWalmartOAuthState(tenantId);
  const url = adapter.buildAuthUrl(tenantId, state);
  await pool.query(
    `INSERT INTO channel_connections (tenant_id, channel, status, credentials)
     VALUES ($1, $2, 'pending', $3::jsonb)
     ON CONFLICT (tenant_id, channel)
     DO UPDATE SET status = 'pending', credentials = EXCLUDED.credentials`,
    [tenantId, channel, JSON.stringify(encryptCredentials({ shop, state }))],
  );
  res.json({ url });
});

channelsRouter.get("/:channel/callback", async (req, res, next) => {
  if (req.query.error) {
    const callbackChannel = ChannelParam.safeParse(routeParam(req.params.channel));
    if (callbackChannel.success && callbackChannel.data === "tiktok" && typeof req.query.state === "string") {
      await clearTikTokPendingConnection(req.query.state);
    }
    if (callbackChannel.success && callbackChannel.data === "etsy" && typeof req.query.state === "string") {
      await clearEtsyPendingConnection(req.query.state);
    }
    res.redirect(303, `${env.APP_URL.replace(/\/$/, "")}/merchant/integrations?error=${callbackChannel.success ? `${callbackChannel.data}_denied` : "authorization_denied"}`);
    return;
  }
  try {
  const channel = ChannelParam.parse(routeParam(req.params.channel));
  const adapter = getChannelAdapter(channel);
  const query = z
    .object({
      code: z.string().min(1),
      state: z.string().min(1),
      shop: z.string().optional(),
      hmac: z.string().min(1).optional(),
      app_key: z.string().optional(),
      sellerId: z.string().min(1).optional(),
      clientId: z.string().optional(),
      type: z.string().optional(),
      error: z.string().optional(),
    })
    .parse(req.query);
  const tenantId = channel === "shopify"
    ? (() => {
        if (!query.hmac || !verifyShopifyCallbackHmac(req.originalUrl)) throw new AppError(401, "Signature Shopify invalide", "INVALID_HMAC");
        const decoded = decodeOAuthState(query.state);
        if (query.shop && normalizeShop(query.shop) !== normalizeShop(decoded.shop)) {
          throw new AppError(400, "La boutique Shopify ne correspond pas à la demande", "SHOP_MISMATCH");
        }
        return decoded.tenantId;
      })()
    : channel === "tiktok"
      ? (() => {
        if (query.app_key && env.TIKTOK_SHOP_APP_KEY && query.app_key !== env.TIKTOK_SHOP_APP_KEY) {
          throw new AppError(400, "L’application TikTok Shop ne correspond pas à la demande", "TIKTOK_APP_MISMATCH");
        }
        return decodeTikTokOAuthState(query.state).tenantId;
      })()
      : channel === "etsy"
        ? decodeEtsyState(query.state).tenantId
        : (() => {
        if (query.type !== "auth" || !query.sellerId || query.clientId !== env.WALMART_CLIENT_ID) {
          throw new AppError(400, "La réponse d’autorisation Walmart est incomplète ou ne correspond pas à l’application", "WALMART_CALLBACK_INVALID");
        }
        return decodeWalmartOAuthState(query.state).tenantId;
      })();
  const pending = await pool.query(
    `SELECT credentials FROM channel_connections WHERE tenant_id = $1 AND channel = $2 AND status = 'pending'`,
    [tenantId, channel],
  );
  const pendingCredentials = decryptCredentials<{ state?: string; codeVerifier?: string }>(pending.rows[0]?.credentials ?? {});
  if (!pendingCredentials.state || pendingCredentials.state !== query.state) {
    throw new AppError(400, "Demande de connexion expirée ou déjà utilisée", "INVALID_STATE");
  }
  await assertPlanAllowsChannel(tenantId, channel);
  const result = await adapter.handleCallback(query.code, tenantId, channel === "etsy" ? pendingCredentials.codeVerifier : query.sellerId);
  // A successful authorization does not prove that the initial import succeeded.
  const importFailed = channel === "tiktok" && result.warnings?.some((warning) => warning.includes("import initial"));
  const connectedLastSync = channel === "walmart" || channel === "etsy" || importFailed ? null : new Date().toISOString();
  const shop = channel === "shopify"
    ? normalizeShop(result.shop ?? query.shop ?? "")
    : String(result.shop ?? (channel === "etsy" ? "Etsy" : "TikTok Shop"));
  await pool.query(
    `INSERT INTO channel_connections (tenant_id, channel, status, credentials, connected_at, last_synced_at)
     VALUES ($1, $2, 'connected', $3::jsonb, now(), $4)
     ON CONFLICT (tenant_id, channel)
     DO UPDATE SET status = 'connected', credentials = EXCLUDED.credentials, connected_at = now(), last_synced_at = EXCLUDED.last_synced_at`,
    [tenantId, channel, JSON.stringify(encryptCredentials({ ...result.credentials, shop })), connectedLastSync],
  );
  const callbackUrl = new URL(`${env.APP_URL.replace(/\/$/, "")}/merchant/integrations`);
  callbackUrl.searchParams.set("connected", channel);
  callbackUrl.searchParams.set("imported", String(result.importedOrders ?? 0));
  if (result.warnings?.length) callbackUrl.searchParams.set("warning", result.warnings.join(" "));
  res.redirect(303, callbackUrl.toString());
  } catch (error) {
    if (error instanceof AppError) {
      if (req.params.channel === "tiktok" && typeof req.query.state === "string") {
        await clearTikTokPendingConnection(req.query.state);
      }
      if (req.params.channel === "etsy" && typeof req.query.state === "string") {
        await clearEtsyPendingConnection(req.query.state);
      }
      res.redirect(303, `${env.APP_URL.replace(/\/$/, "")}/merchant/integrations?error=${encodeURIComponent(error.message)}`);
      return;
    }
    if (req.params.channel === "tiktok") {
      if (typeof req.query.state === "string") await clearTikTokPendingConnection(req.query.state);
      res.redirect(303, `${env.APP_URL.replace(/\/$/, "")}/merchant/integrations?error=${encodeURIComponent("La connexion TikTok Shop a échoué. Vérifiez la configuration puis réessayez.")}`);
      return;
    }
    if (req.params.channel === "etsy" && typeof req.query.state === "string") await clearEtsyPendingConnection(req.query.state);
    next(error);
  }
});

async function clearTikTokPendingConnection(state: string) {
  try {
    const decoded = decodeTikTokOAuthState(state);
    const result = await pool.query(
      `SELECT credentials FROM channel_connections
       WHERE tenant_id = $1 AND channel = 'tiktok' AND status = 'pending'`,
      [decoded.tenantId],
    );
    const pending = decryptCredentials<{ state?: string }>(result.rows[0]?.credentials ?? {});
    if (pending.state !== state) return;
    await pool.query(
      `UPDATE channel_connections
       SET status = 'disconnected', credentials = '{}'::jsonb, connected_at = NULL, last_synced_at = NULL
       WHERE tenant_id = $1 AND channel = 'tiktok' AND status = 'pending'`,
      [decoded.tenantId],
    );
  } catch {
    // The callback can still report the authorization error if cleanup fails.
  }
}

async function clearEtsyPendingConnection(state: string) {
  try {
    const decoded = decodeEtsyState(state);
    const result = await pool.query(
      "SELECT credentials FROM channel_connections WHERE tenant_id=$1 AND channel='etsy' AND status='pending'",
      [decoded.tenantId],
    );
    const pending = decryptCredentials<{ state?: string }>(result.rows[0]?.credentials ?? {});
    if (pending.state !== state) return;
    await pool.query(
      "UPDATE channel_connections SET status='disconnected', credentials='{}'::jsonb, connected_at=NULL, last_synced_at=NULL WHERE tenant_id=$1 AND channel='etsy' AND status='pending'",
      [decoded.tenantId],
    );
  } catch {
    // Keep the callback response safe if pending-state cleanup is unavailable.
  }
}

// Read-only catalog preview for the signed-in tenant's authorized shop.
channelsRouter.get("/tiktok/products", requireAuth, requirePaidPlan, async (req, res) => {
  const tenantId = req.auth!.tenantId;
  await assertPlanAllowsChannel(tenantId, "tiktok");
  const connection = await pool.query(
    "SELECT 1 FROM channel_connections WHERE tenant_id=$1 AND channel='tiktok' AND status='connected'",
    [tenantId],
  );
  if (!connection.rows.length) throw new AppError(409, "Connectez TikTok Shop avant de consulter les produits.", "CHANNEL_NOT_CONNECTED");
  const credentials = await getFreshTikTokCredentials(tenantId);
  const products = await readTikTokProducts(credentials);
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ data: products, preview: true });
});

channelsRouter.delete("/:channel", requireAuth, async (req, res) => {
  const channel = ChannelParam.parse(routeParam(req.params.channel));
  const adapter = getChannelAdapter(channel);
  await adapter.disconnect(req.auth!.tenantId);
  res.status(204).end();
});

channelsRouter.post("/:channel/sync", requireAuth, requirePaidPlan, async (req, res) => {
  const channel = ChannelParam.parse(routeParam(req.params.channel));
  const tenantId = req.auth!.tenantId;
  await assertPlanAllowsChannel(tenantId, channel);
  const connected = await pool.query(
    `SELECT credentials FROM channel_connections WHERE tenant_id = $1 AND channel = $2 AND status = 'connected' LIMIT 1`,
    [tenantId, channel],
  );
  if (!connected.rows[0]) throw new AppError(409, `Connectez ${channel === "shopify" ? "Shopify" : "TikTok Shop"} avant de synchroniser les commandes.`, "CHANNEL_NOT_CONNECTED");
  let syncedOrders: number;
  let warnings: string[] = [];
  if (channel === "tiktok") {
    const credentials = await getFreshTikTokCredentials(tenantId);
    warnings = await registerTikTokOrderWebhooks(credentials);
    syncedOrders = await syncRecentTikTokOrders(tenantId, credentials);
  } else if (channel === "walmart") {
    const credentials = await getFreshWalmartCredentials(tenantId);
    syncedOrders = await syncRecentWalmartOrders(tenantId, credentials);
  } else if (channel === "etsy") {
    const credentials = await getFreshEtsyCredentials(tenantId);
    syncedOrders = await syncRecentEtsyOrders(tenantId, credentials);
  } else if (channel === "shopify") {
    const credentials = decryptCredentials<{ shop?: string; accessToken?: string }>(connected.rows[0].credentials);
    if (!credentials?.shop || !credentials.accessToken) throw new AppError(409, "La connexion Shopify doit être réautorisée.", "SHOPIFY_REAUTH_REQUIRED");
    syncedOrders = await syncRecentShopifyOrders(normalizeShop(credentials.shop), credentials.accessToken, tenantId);
  } else {
    throw new AppError(501, "La synchronisation Walmart sera disponible ultérieurement.", "CHANNEL_SYNC_NOT_IMPLEMENTED");
  }
  const lastSyncedAt = new Date().toISOString();
  await pool.query(
    `UPDATE channel_connections SET last_synced_at = $1 WHERE tenant_id = $2 AND channel = $3 AND status = 'connected'`,
    [lastSyncedAt, tenantId, channel],
  );
  res.json({ data: { channel, syncedOrders, lastSyncedAt, ...(warnings.length ? { warnings } : {}) } });
});

export async function shopifyWebhookHandler(req: Request, res: Response) {
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(typeof req.body === "string" ? req.body : JSON.stringify(req.body ?? {}));
  const headers = Object.fromEntries(Object.entries(req.headers).map(([key, value]) => [key.toLowerCase(), Array.isArray(value) ? value[0] : value]));
  const adapter = getChannelAdapter("shopify");
  if (!adapter.verifyWebhook(headers, rawBody)) {
    throw new AppError(401, "HMAC Shopify invalide", "INVALID_HMAC");
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody.toString("utf8"));
  } catch {
    throw new AppError(400, "JSON webhook invalide", "INVALID_JSON");
  }

  const shop = String(headers["x-shopify-shop-domain"] ?? "");
  const tenantId = await resolveTenantByShop(shop);
  if (!tenantId) {
    res.status(202).json({ ok: true, ignored: true });
    return;
  }

  const order = adapter.parseOrder(payload);
  if (!order) {
    res.status(202).json({ ok: true, ignored: true });
    return;
  }

  const topic = headers["x-shopify-topic"] ?? "orders/create";
  const eventType = `shopify.${topic}`;
  const eventId = `${shop}:${order.externalOrderId}`;
  const claimed = await claimEvent(eventType, eventId, payload);
  if (!claimed) {
    res.status(200).json({ ok: true, duplicate: true });
    return;
  }

  try {
    const stored = await persistNormalizedOrder(tenantId, order);
    await pool.query(
      `UPDATE channel_connections SET last_synced_at = now() WHERE tenant_id = $1 AND channel = 'shopify' AND status IN ('connected', 'pending')`,
      [tenantId],
    );
    res.status(201).json({ ok: true, orderId: stored.id });
  } catch (error) {
    await pool.query(`DELETE FROM events WHERE type = $1 AND external_id = $2`, [eventType, eventId]);
    throw error;
  }
}

function verifyShopifyCallbackHmac(originalUrl: string) {
  if (!env.SHOPIFY_API_SECRET || env.SHOPIFY_API_SECRET === "dev-shopify-secret") return false;
  const queryString = originalUrl.split("?", 2)[1] ?? "";
  const params = new URLSearchParams(queryString);
  const supplied = params.get("hmac");
  if (!supplied || !/^[a-f0-9]{64}$/i.test(supplied)) return false;
  params.delete("hmac");
  params.sort();
  const message = [...params.entries()]
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  const expected = createHmac("sha256", env.SHOPIFY_API_SECRET).update(message).digest();
  const actual = Buffer.from(supplied, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
