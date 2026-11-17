export const COOKIE_CONSENT_KEY = "crafly_cookies";

export type CookieConsent = "all" | "necessary";

export function parseCookieConsent(raw: unknown): CookieConsent | null {
  if (raw === "all" || raw === "necessary") return raw;
  return null;
}
