import { pool } from "../../db/pool.js";
import type { ChannelAdapter } from "../types.js";
import { buildAuthUrl, handleCallback } from "./oauth.js";
import { parseOrder, verifyHmac } from "./webhook.js";

export const shopifyAdapter: ChannelAdapter = {
  id: "shopify",
  buildAuthUrl,
  handleCallback,
  verifyWebhook: verifyHmac,
  parseOrder,
  async disconnect(tenantId: string) {
    await pool.query(
      `UPDATE channel_connections
       SET status = 'disconnected', credentials = '{}'::jsonb, connected_at = NULL
       WHERE tenant_id = $1 AND channel = 'shopify'`,
      [tenantId],
    );
  },
};
