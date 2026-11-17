import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { CHANNEL_IDS, getChannelAdapter } from "../channels/registry.js";
import { claimEvent, persistNormalizedOrder, resolveTenantByShop } from "../channels/shopify/ingest.js";
import { decodeOAuthState, encodeOAuthState, normalizeShop } from "../channels/shopify/oauth.js";
import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import { routeParam } from "../http.js";
import { requireAuth } from "../middleware/auth.js";

export const channelsRouter = Router();

const ChannelParam = z.enum(["shopify", "tiktok", "walmart"]);
const ConnectBody = z.object({
  shop: z.string().min(3).optional(),
});

channelsRouter.get("/", requireAuth, async (req, res) => {
  const tenantId = req.auth!.tenantId;
  const rows = await pool.query(
    `SELECT id, channel, status, connected_at, credentials
     FROM channel_connections WHERE tenant_id = $1`,
    [tenantId],
  );
  const byChannel = new Map(rows.rows.map((row) => [row.channel as string, row]));
  res.json({
    data: CHANNEL_IDS.map((id) => {
      const row = byChannel.get(id);
      return {
        id,
        status: (row?.status as string | undefined) ?? "disconnected",
        connectedAt: row?.connected_at ?? null,
        shop: (row?.credentials as { shop?: string } | undefined)?.shop ?? null,
      };
    }),
  });
});

channelsRouter.post("/:channel/connect", requireAuth, async (req, res) => {
  const channel = ChannelParam.parse(routeParam(req.params.channel));
  const adapter = getChannelAdapter(channel);
  const tenantId = req.auth!.tenantId;
  const body = ConnectBody.parse(req.body ?? {});
  const shop = normalizeShop(body.shop ?? (typeof req.query.shop === "string" ? req.query.shop : ""));
  if (channel === "shopify" && !shop) {
    throw new AppError(400, "Paramètre shop requis", "SHOP_REQUIRED");
  }
  const state = encodeOAuthState(tenantId, shop || channel);
  await pool.query(
    `INSERT INTO channel_connections (tenant_id, channel, status, credentials)
     VALUES ($1, $2, 'pending', $3::jsonb)
     ON CONFLICT (tenant_id, channel)
     DO UPDATE SET status = 'pending', credentials = EXCLUDED.credentials`,
    [tenantId, channel, JSON.stringify({ shop, state })],
  );
  const url = adapter.buildAuthUrl(tenantId, state);
  res.json({ url });
});

channelsRouter.get("/:channel/callback", async (req, res) => {
  const channel = ChannelParam.parse(routeParam(req.params.channel));
  const adapter = getChannelAdapter(channel);
  const query = z
    .object({
      code: z.string().min(1),
      state: z.string().min(1),
      shop: z.string().optional(),
    })
    .parse(req.query);
  const decoded = decodeOAuthState(query.state);
  const result = await adapter.handleCallback(query.code, decoded.tenantId);
  const shop = normalizeShop(result.shop ?? query.shop ?? decoded.shop);
  await pool.query(
    `INSERT INTO channel_connections (tenant_id, channel, status, credentials, connected_at)
     VALUES ($1, $2, 'connected', $3::jsonb, now())
     ON CONFLICT (tenant_id, channel)
     DO UPDATE SET status = 'connected', credentials = EXCLUDED.credentials, connected_at = now()`,
    [decoded.tenantId, channel, JSON.stringify({ ...result.credentials, shop })],
  );
  res.json({ ok: true, shop, channel });
});

channelsRouter.delete("/:channel", requireAuth, async (req, res) => {
  const channel = ChannelParam.parse(routeParam(req.params.channel));
  const adapter = getChannelAdapter(channel);
  await adapter.disconnect(req.auth!.tenantId);
  res.status(204).end();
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
  const claimed = await claimEvent(`shopify.${topic}`, order.externalOrderId, payload);
  if (!claimed) {
    res.status(200).json({ ok: true, duplicate: true });
    return;
  }

  const stored = await persistNormalizedOrder(tenantId, order);
  res.status(201).json({ ok: true, orderId: stored.id });
}
