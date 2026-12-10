import { pool } from "../../db/pool.js";
import type { ChannelAdapter } from "../types.js";
import { buildWalmartAuthUrl, handleWalmartCallback, removeWalmartOrderWebhooks, type WalmartCredentials } from "./oauth.js";
import { normalizeWalmartOrder } from "./sync.js";
import { decryptCredentials } from "../../services/credentials.js";

export const walmartAdapter: ChannelAdapter = {
  id: "walmart",
  buildAuthUrl: buildWalmartAuthUrl,
  handleCallback: handleWalmartCallback,
  verifyWebhook: () => false,
  parseOrder(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
    return normalizeWalmartOrder(payload as Record<string, unknown>);
  },
  async disconnect(tenantId: string) {
    const result = await pool.query(
      `SELECT credentials FROM channel_connections WHERE tenant_id = $1 AND channel = 'walmart' AND status = 'connected' LIMIT 1`,
      [tenantId],
    );
    const credentials = result.rows[0] ? decryptCredentials<WalmartCredentials>(result.rows[0].credentials) : undefined;
    if (credentials?.webhookSubscriptionIds?.length) await removeWalmartOrderWebhooks(credentials);
    await pool.query(
      `UPDATE channel_connections SET status = 'disconnected', credentials = '{}'::jsonb, connected_at = NULL
       WHERE tenant_id = $1 AND channel = 'walmart'`,
      [tenantId],
    );
  },
};
