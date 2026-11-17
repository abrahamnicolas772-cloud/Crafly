import { pool } from "../db/pool.js";
import { AppError } from "../errors.js";
import type { ChannelAdapter, ChannelId } from "./types.js";

export function stubAdapter(id: ChannelId): ChannelAdapter {
  const soon = (): never => {
    throw new AppError(501, `${id} bientôt disponible`, "NOT_IMPLEMENTED");
  };
  return {
    id,
    buildAuthUrl: () => soon(),
    handleCallback: async () => soon(),
    verifyWebhook: () => false,
    parseOrder: () => null,
    async disconnect(tenantId: string) {
      await pool.query(`DELETE FROM channel_connections WHERE tenant_id = $1 AND channel = $2`, [tenantId, id]);
    },
  };
}
