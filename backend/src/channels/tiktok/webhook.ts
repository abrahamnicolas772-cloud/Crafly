import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import { env } from "../../env.js";
import { AppError } from "../../errors.js";
import { pool } from "../../db/pool.js";
import { claimEvent, persistNormalizedOrder, updateMarketplaceOrderStatus } from "../shopify/ingest.js";
import { decryptCredentials } from "../../services/credentials.js";
import { getFreshTikTokCredentials, type TikTokCredentials } from "./oauth.js";
import { getTikTokOrderDetails, normalizeTikTokOrder } from "./sync.js";

export function verifyTikTokWebhook(headers: Record<string, string | undefined>, rawBody: Buffer) {
  if (!env.TIKTOK_SHOP_APP_KEY || !env.TIKTOK_SHOP_APP_SECRET) return false;
  const supplied = headers["x-tt-signature"] ?? headers.authorization;
  if (!supplied) return false;
  const signature = supplied.replace(/^sha256=/i, "").trim();
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", env.TIKTOK_SHOP_APP_SECRET)
    .update(env.TIKTOK_SHOP_APP_KEY)
    .update(rawBody)
    .digest();
  const actual = Buffer.from(signature, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function tikTokWebhookHandler(req: Request, res: Response) {
  const rawBody = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(typeof req.body === "string" ? req.body : JSON.stringify(req.body ?? {}));
  const headers = Object.fromEntries(
    Object.entries(req.headers).map(([key, value]) => [key.toLowerCase(), Array.isArray(value) ? value[0] : value]),
  );
  if (!verifyTikTokWebhook(headers, rawBody)) {
    throw new AppError(401, "Signature TikTok Shop invalide", "TIKTOK_INVALID_WEBHOOK_SIGNATURE");
  }

  let payload: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(rawBody.toString("utf8"));
    if (!isRecord(parsed)) throw new Error("invalid payload");
    payload = parsed;
  } catch {
    throw new AppError(400, "JSON webhook TikTok Shop invalide", "TIKTOK_INVALID_WEBHOOK_JSON");
  }

  const data = isRecord(payload.data) ? payload.data : {};
  const sellerOpenId = String(payload.seller_open_id ?? "");
  const shopId = String(payload.shop_id ?? data.shop_id ?? "");
  const externalOrderId = String(data.order_id ?? payload.order_id ?? "");
  const marketplaceStatus = String(data.order_status ?? payload.order_status ?? "").toUpperCase();
  if ((!sellerOpenId && !shopId) || !externalOrderId || !marketplaceStatus) {
    res.status(202).json({ ok: true, ignored: true });
    return;
  }

  // TikTok's ORDER_STATUS_CHANGE payload identifies the shop with shop_id and
  // normally omits seller_open_id. Channel credentials are encrypted at rest,
  // so they cannot be looked up using a JSON SQL predicate.
  const connectionRows = await pool.query(
    `SELECT tenant_id, credentials FROM channel_connections
     WHERE channel = 'tiktok' AND status IN ('connected', 'pending')`,
  );
  const matchedConnection = connectionRows.rows.find((row) => {
    try {
      const credentials = decryptCredentials<Partial<TikTokCredentials>>(row.credentials ?? {});
      if (shopId) return Boolean(credentials.shops?.some((shop) => shop.id === shopId));
      return Boolean(sellerOpenId && credentials.openId === sellerOpenId);
    } catch {
      return false;
    }
  });
  const tenantId = matchedConnection?.tenant_id as string | undefined;
  if (!tenantId) {
    res.status(202).json({ ok: true, ignored: true });
    return;
  }

  const eventId = String(payload.tts_notification_id ?? `${shopId || sellerOpenId}:${externalOrderId}:${marketplaceStatus}:${data.update_time ?? payload.timestamp ?? ""}`);
  const eventType = "tiktok.ORDER_STATUS_CHANGE";
  const claimed = await claimEvent(eventType, eventId, { shop_id: shopId || undefined, order_id: externalOrderId, order_status: marketplaceStatus });
  if (!claimed) {
    res.status(200).json({ ok: true, duplicate: true });
    return;
  }

  try {
    if (marketplaceStatus === "UNPAID") {
      res.status(200).json({ ok: true, ignored: true, status: marketplaceStatus });
      return;
    }

    const credentials = await getFreshTikTokCredentials(tenantId);
    const shops = credentials.shops.filter((shop) => !shopId || shop.id === shopId);
    let normalized = null;
    let lastError: unknown;
    for (const shop of shops) {
      try {
        const details = await getTikTokOrderDetails(credentials.accessToken, shop, [externalOrderId]);
        const record = details.find((order) => String(order.id ?? order.order_id ?? "") === externalOrderId);
        if (record) {
          normalized = normalizeTikTokOrder({ ...record, order_status: marketplaceStatus });
          break;
        }
      } catch (error) {
        lastError = error;
      }
    }
    if (!normalized) {
      if (lastError) throw lastError;
      throw new AppError(502, "TikTok Shop n’a pas renvoyé le détail de la commande", "TIKTOK_ORDER_DETAIL_MISSING");
    }

    const existing = await pool.query(
      `SELECT id FROM orders WHERE tenant_id = $1 AND platform = 'tiktok' AND external_order_id = $2 LIMIT 1`,
      [tenantId, externalOrderId],
    );
    if (existing.rows[0]) {
      await updateMarketplaceOrderStatus(tenantId, "tiktok", externalOrderId, marketplaceStatus);
      await markTikTokSync(tenantId);
      res.status(200).json({ ok: true, updated: true });
      return;
    }
    const stored = await persistNormalizedOrder(tenantId, normalized, "tiktok");
    await markTikTokSync(tenantId);
    res.status(201).json({ ok: true, orderId: stored.id, marketplaceStatus });
  } catch (error) {
    await pool.query(`DELETE FROM events WHERE type = $1 AND external_id = $2`, [eventType, eventId]);
    throw error;
  }
}

async function markTikTokSync(tenantId: string) {
  await pool.query(
    `UPDATE channel_connections SET last_synced_at = now()
     WHERE tenant_id = $1 AND channel = 'tiktok' AND status IN ('connected', 'pending')`,
    [tenantId],
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
