import { pool } from "../../db/pool.js";
import type { ChannelAdapter } from "../types.js";
import { handleEtsyCallback, type EtsyCredentials } from "./oauth.js";
import { normalizeEtsyReceipt } from "./sync.js";
import { decryptCredentials } from "../../services/credentials.js";

export const etsyAdapter: ChannelAdapter = {
  id: "etsy",
  buildAuthUrl() { throw new Error("Etsy OAuth requires a PKCE verifier stored by the channel route."); },
  async handleCallback(code, tenantId, verifier) {
    if (!verifier) throw new Error("Missing Etsy PKCE verifier");
    return handleEtsyCallback(code, tenantId, verifier);
  },
  verifyWebhook: () => false,
  parseOrder(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
    return normalizeEtsyReceipt(payload as Parameters<typeof normalizeEtsyReceipt>[0]);
  },
  async disconnect(tenantId) {
    const row = (await pool.query("SELECT credentials FROM channel_connections WHERE tenant_id=$1 AND channel='etsy'", [tenantId])).rows[0];
    if (row) decryptCredentials<EtsyCredentials>(row.credentials);
    await pool.query(
      "UPDATE channel_connections SET status='disconnected', credentials='{}'::jsonb, connected_at=NULL, last_synced_at=NULL WHERE tenant_id=$1 AND channel='etsy'",
      [tenantId],
    );
  },
};
