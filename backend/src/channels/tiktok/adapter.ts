import { pool } from "../../db/pool.js";
import type { ChannelAdapter } from "../types.js";
import { buildTikTokAuthUrl, getFreshTikTokCredentials, handleTikTokCallback, removeTikTokOrderWebhooks, type TikTokCredentials } from "./oauth.js";
import { normalizeTikTokOrder } from "./sync.js";
import { verifyTikTokWebhook } from "./webhook.js";
import { decryptCredentials } from "../../services/credentials.js";

export const tiktokAdapter: ChannelAdapter = {
  id: "tiktok",
  buildAuthUrl: buildTikTokAuthUrl,
  handleCallback: handleTikTokCallback,
  verifyWebhook: verifyTikTokWebhook,
  parseOrder(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
    const record = payload as Record<string, unknown>;
    return normalizeTikTokOrder(record);
  },
  async disconnect(tenantId: string) {
    const row = await pool.query(
      `SELECT credentials FROM channel_connections WHERE tenant_id = $1 AND channel = 'tiktok'`,
      [tenantId],
    );
    if (!row.rows[0]) return;
    let credentials = decryptCredentials<TikTokCredentials>(row.rows[0].credentials);
    if (credentials?.refreshToken && credentials?.accessToken) {
      credentials = await getFreshTikTokCredentials(tenantId);
      await removeTikTokOrderWebhooks(credentials);
    }
    await pool.query(
      `UPDATE channel_connections SET status = 'disconnected', credentials = '{}'::jsonb, connected_at = NULL
       WHERE tenant_id = $1 AND channel = 'tiktok'`,
      [tenantId],
    );
  },
};
