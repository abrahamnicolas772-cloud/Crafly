import { pool } from "../../db/pool.js";
import type { ChannelAdapter } from "../types.js";
import { buildAuthUrl, handleCallback, removeOrdersWebhook } from "./oauth.js";
import { parseOrder, verifyHmac } from "./webhook.js";
import { decryptCredentials } from "../../services/credentials.js";

export const shopifyAdapter: ChannelAdapter = {
  id: "shopify",
  buildAuthUrl,
  handleCallback,
  verifyWebhook: verifyHmac,
  parseOrder,
  async disconnect(tenantId: string) {
    const row = await pool.query(
      `SELECT credentials FROM channel_connections WHERE tenant_id = $1 AND channel = 'shopify'`,
      [tenantId],
    );
    const credentials = decryptCredentials<{ shop?: string; accessToken?: string; ordersWebhookId?: string; ordersWebhookIds?: string[] }>(row.rows[0]?.credentials ?? {});
    const webhookIds = credentials.ordersWebhookIds ?? (credentials.ordersWebhookId ? [credentials.ordersWebhookId] : []);
    if (credentials.shop && credentials.accessToken) {
      for (const webhookId of webhookIds) await removeOrdersWebhook(credentials.shop, credentials.accessToken, webhookId);
    }
    await pool.query(
      `UPDATE channel_connections
       SET status = 'disconnected', credentials = '{}'::jsonb, connected_at = NULL
       WHERE tenant_id = $1 AND channel = 'shopify'`,
      [tenantId],
    );
  },
};
