"use client";

import { LANDING_LOCALES } from "@/lib/locale";
import { useLandingLocale } from "@/components/landing/LandingLocale";

export function LanguageToggle() {
  const { locale, setLocale } = useLandingLocale();

  return (
    <div
      className="flex h-8 items-center rounded-full border border-white/10 bg-white/[0.04] p-0.5 backdrop-blur-md"
      role="group"
      aria-label={locale === "fr" ? "Langue" : "Language"}
    >
      {LANDING_LOCALES.map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLocale(code)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide transition ${
              active ? "bg-white/15 text-white" : "text-white/45 hover:text-white/80"
            }`}
            aria-pressed={active}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
