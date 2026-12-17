import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import { pool } from "../../db/pool.js";
import { env } from "../../env.js";
import { AppError } from "../../errors.js";
import { claimEvent, persistNormalizedOrder, updateMarketplaceOrderStatus } from "../shopify/ingest.js";
import { normalizeWalmartOrder } from "./sync.js";
import { decryptCredentials } from "../../services/credentials.js";

export async function walmartWebhookHandler(req: Request, res: Response) {
  const rawBody = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(typeof req.body === "string" ? req.body : JSON.stringify(req.body ?? {}));
  const signature = req.header("x-walmart-signature") ?? req.header("authorization") ?? "";
  if (!verifyWalmartSignature(signature, rawBody)) {
    throw new AppError(401, "Signature du webhook Walmart invalide", "WALMART_INVALID_WEBHOOK_SIGNATURE");
  }

  let payload: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(rawBody.toString("utf8"));
    if (!isRecord(parsed)) throw new Error("invalid payload");
    payload = parsed;
  } catch {
    throw new AppError(400, "JSON du webhook Walmart invalide", "WALMART_INVALID_WEBHOOK_JSON");
  }
  const source = isRecord(payload.source) ? payload.source : {};
  const eventType = String(source.eventType ?? "");
  const eventId = String(source.eventId ?? "");
  const eventPayload = isRecord(payload.payload) ? payload.payload : {};
  const order = isRecord(eventPayload.order) ? eventPayload.order : {};
  const sellerId = String(eventPayload.partnerId ?? order.partnerId ?? "");
  const externalOrderId = String(order.purchaseOrderId ?? eventPayload.purchaseOrderId ?? "");
  const subEvent = String(isRecord(eventPayload.meta) ? eventPayload.meta.subEventType ?? "" : "");
  if (eventType !== "ORDER_UPDATES" || !eventId || !sellerId || !externalOrderId) {
    res.status(202).json({ ok: true, ignored: true });
    return;
  }

  const connections = await pool.query(
    `SELECT tenant_id, credentials FROM channel_connections WHERE channel = 'walmart' AND status = 'connected'`,
  );
  const connection = connections.rows.find((row) => {
    try { return decryptCredentials<{ sellerId?: string }>(row.credentials).sellerId === sellerId; }
    catch { return false; }
  });
  const tenantId = connection?.tenant_id as string | undefined;
  if (!tenantId) {
    res.status(202).json({ ok: true, ignored: true });
    return;
  }
  const claimed = await claimEvent("walmart.ORDER_UPDATES", eventId, {
    eventType,
    subEvent,
    sellerId,
    purchaseOrderId: externalOrderId,
  });
  if (!claimed) {
    res.status(200).json({ ok: true, duplicate: true });
    return;
  }

  try {
    const marketplaceStatus = subEvent === "PO_LINE_AUTOCANCELLED" || subEvent === "FRAUD_CANCEL"
      ? "CANCELLED"
      : subEvent === "INTENT_TO_CANCEL"
        ? "INTENT_TO_CANCEL"
        : String(order.marketplaceStatus ?? "CREATED").toUpperCase();
    const existing = await pool.query(
      `SELECT id FROM orders WHERE tenant_id = $1 AND platform = 'walmart' AND external_order_id = $2 LIMIT 1`,
      [tenantId, externalOrderId],
    );
    if (existing.rows[0]) {
      await updateMarketplaceOrderStatus(tenantId, "walmart", externalOrderId, marketplaceStatus);
    } else {
      const normalized = normalizeWalmartOrder({ ...order, purchaseOrderId: externalOrderId, marketplaceStatus });
      if (normalized) await persistNormalizedOrder(tenantId, normalized, "walmart");
    }
    await pool.query(
      `UPDATE channel_connections SET last_synced_at = now() WHERE tenant_id = $1 AND channel = 'walmart' AND status = 'connected'`,
      [tenantId],
    );
    res.status(200).json({ ok: true, eventId });
  } catch (error) {
    await pool.query(`DELETE FROM events WHERE type = $1 AND external_id = $2`, ["walmart.ORDER_UPDATES", eventId]);
    throw error;
  }
}

function verifyWalmartSignature(signature: string, rawBody: Buffer) {
  if (!env.WALMART_CLIENT_SECRET || !signature) return false;
  const normalized = signature.replace(/^sha256=/i, "").trim();
  if (!/^[a-f0-9]{64}$/i.test(normalized)) return false;
  const expected = createHmac("sha256", env.WALMART_CLIENT_SECRET).update(rawBody).digest();
  const actual = Buffer.from(normalized, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
