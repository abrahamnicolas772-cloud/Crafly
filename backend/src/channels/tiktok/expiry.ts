// TikTok responses can contain Unix seconds. Accept relative seconds from
// older responses too, without adding the current timestamp twice.
export function tokenExpiresAt(value: number | undefined, now = Date.now()): number {
  if (value === undefined || !Number.isFinite(value) || value <= 0) return 0;
  return value >= 1_000_000_000 ? value * 1000 : now + value * 1000;
}
