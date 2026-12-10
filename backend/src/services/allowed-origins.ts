import { pool } from "../db/pool.js";

const cache = new Map<string, { expiresAt: number; origins: Set<string> }>();
const TTL_MS = 60_000;

export function normalizeOrigin(value: string) {
  const input = value.trim();
  if (!input) return null;
  try {
    const url = new URL(input.includes("://") ? input : `https://${input}`);
    if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export async function getTenantAllowedOrigins(tenantId: string) {
  const cached = cache.get(tenantId);
  if (cached && cached.expiresAt > Date.now()) return cached.origins;
  const result = await pool.query(
    `SELECT value FROM tenant_configs WHERE tenant_id = $1 AND config_key = 'merchant_settings' LIMIT 1`,
    [tenantId],
  );
  const settings = result.rows[0]?.value as { allowedDomains?: unknown } | undefined;
  const values = typeof settings?.allowedDomains === "string" ? settings.allowedDomains.split(/[\s,;]+/) : [];
  const origins = new Set(values.map(normalizeOrigin).filter((value): value is string => Boolean(value)));
  cache.set(tenantId, { expiresAt: Date.now() + TTL_MS, origins });
  return origins;
}

export function clearTenantAllowedOriginsCache(tenantId: string) {
  cache.delete(tenantId);
}
