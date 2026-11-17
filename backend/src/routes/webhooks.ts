import { Router } from "express";
import { pool } from "../db/pool.js";
import { ingestOrder } from "../services/orders.js";

export const webhooksRouter = Router();

webhooksRouter.post("/tiktok", async (req, res) => {
  await ingestGenericWebhook("tiktok", req.body, req.header("x-tts-shop-id"));
  res.status(202).json({ ok: true });
});

webhooksRouter.post("/walmart", async (req, res) => {
  await ingestGenericWebhook("walmart", req.body, req.header("x-walmart-correlation-id"));
  res.status(202).json({ ok: true });
});

async function ingestGenericWebhook(platform: "tiktok" | "walmart", payload: unknown, storeId: string | undefined) {
  const tenantId = storeId ? await resolveTenant(platform, storeId) : null;
  const eventId =
    (payload && typeof payload === "object" && "event_id" in payload
      ? String((payload as { event_id: unknown }).event_id)
      : null) ?? storeId ?? null;
  const stored = await storeWebhook({
    tenantId,
    platform,
    eventId,
    eventType: `${platform}.order`,
    payload,
  });
  if (!stored || !tenantId) return;

  const orderId =
    payload && typeof payload === "object" && "order_id" in payload
      ? String((payload as { order_id: unknown }).order_id)
      : eventId;
  if (orderId) {
    await ingestOrder({
      tenantId,
      platform,
      externalOrderId: orderId,
      lineItems: payload,
      rawPayload: payload,
    });
    await markWebhook(stored.id, "processed");
  }
}

async function resolveTenant(platform: string, storeIdentifier: string) {
  if (!storeIdentifier) return null;
  const result = await pool.query(
    `SELECT tenant_id FROM platform_connections
     WHERE platform = $1 AND store_identifier = $2 AND status = 'connected'
     LIMIT 1`,
    [platform, storeIdentifier],
  );
  return (result.rows[0]?.tenant_id as string | undefined) ?? null;
}

async function storeWebhook(input: {
  tenantId: string | null;
  platform: string;
  eventId: string | null;
  eventType: string;
  payload: unknown;
}) {
  try {
    const result = await pool.query(
      `INSERT INTO webhook_events (tenant_id, platform, event_id, event_type, payload)
       VALUES ($1, $2, $3, $4, $5::jsonb)
       RETURNING id`,
      [input.tenantId, input.platform, input.eventId, input.eventType, JSON.stringify(input.payload ?? {})],
    );
    return result.rows[0] as { id: string };
  } catch (error: unknown) {
    if (typeof error === "object" && error && "code" in error && error.code === "23505") {
      return null;
    }
    throw error;
  }
}

async function markWebhook(id: string, status: "processed" | "ignored" | "error") {
  await pool.query(`UPDATE webhook_events SET status = $1 WHERE id = $2`, [status, id]);
}
