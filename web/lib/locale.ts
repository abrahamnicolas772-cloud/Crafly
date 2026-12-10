export const LANDING_LOCALES = ["en", "fr"] as const;

export type LandingLocale = (typeof LANDING_LOCALES)[number];

export const DEFAULT_LANDING_LOCALE: LandingLocale = "en";

export const LANDING_LOCALE_KEY = "crafly_lang";

export function parseLandingLocale(raw: unknown): LandingLocale | null {
  if (raw === "fr" || raw === "en") return raw;
  return null;
}

export function persistLocaleCookie(locale: LandingLocale) {
  document.cookie = `${LANDING_LOCALE_KEY}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export function readDocumentCookieLocale(): LandingLocale | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|; )crafly_lang=(fr|en)/);
  return match ? parseLandingLocale(match[1]) : null;
}
