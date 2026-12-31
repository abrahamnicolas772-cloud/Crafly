"use client";

import { getAppCopy } from "@/lib/app-copy";
import { getLandingCopy } from "@/lib/landing-copy";
import {
  LANDING_LOCALE_KEY,
  DEFAULT_LANDING_LOCALE,
  parseLandingLocale,
  persistLocaleCookie,
  readDocumentCookieLocale,
  type LandingLocale,
} from "@/lib/locale";
import { readStore, writeStore } from "@/lib/browser-store";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type LandingLocaleContextValue = {
  locale: LandingLocale;
  setLocale: (next: LandingLocale) => void;
};

const LandingLocaleContext = createContext<LandingLocaleContextValue | null>(null);

export function LandingLocaleProvider({ children, initialLocale = DEFAULT_LANDING_LOCALE }: { children: ReactNode; initialLocale?: LandingLocale }) {
  const [locale, setLocaleState] = useState<LandingLocale>(initialLocale);

  useEffect(() => {
    const stored = readStore(LANDING_LOCALE_KEY, DEFAULT_LANDING_LOCALE, parseLandingLocale);
    const fromCookie = readDocumentCookieLocale();
    const next = initialLocale || stored || fromCookie || DEFAULT_LANDING_LOCALE;
    setLocaleState(next);
    persistLocaleCookie(next);
    document.documentElement.lang = next;
  }, [initialLocale]);

  const value = useMemo<LandingLocaleContextValue>(
    () => ({
      locale,
      setLocale: (next: LandingLocale) => {
        setLocaleState(next);
        writeStore(LANDING_LOCALE_KEY, next);
        persistLocaleCookie(next);
        document.documentElement.lang = next;
      },
    }),
    [locale],
  );

  return <LandingLocaleContext.Provider value={value}>{children}</LandingLocaleContext.Provider>;
}

export function useLandingLocale() {
  const ctx = useContext(LandingLocaleContext);
  if (!ctx) {
    return { locale: DEFAULT_LANDING_LOCALE, setLocale: () => undefined };
  }
  return ctx;
}

export function useLandingCopy() {
  const { locale } = useLandingLocale();
  return getLandingCopy(locale);
}

export function useAppCopy() {
  const { locale } = useLandingLocale();
  return getAppCopy(locale);
}
