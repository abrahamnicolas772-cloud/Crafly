"use client";

import { LANDING_LOCALES } from "@/lib/locale";
import { useLandingLocale } from "@/components/landing/LandingLocale";
import { ChevronDown, Globe2 } from "lucide-react";

export function LanguageToggle({ theme = "dark" }: { theme?: "dark" | "light" }) {
  const { locale, setLocale } = useLandingLocale();

  return (
    <label className={`inline-flex h-9 items-center gap-1.5 transition ${theme === "light" ? "text-[#59645d]/70 hover:text-[#18221b]" : "text-white/55 hover:text-white"}`}>
      <Globe2 size={15} strokeWidth={1.7} aria-hidden />
      <select
        value={locale}
        onChange={(event) => {
          const next = event.target.value as (typeof LANDING_LOCALES)[number];
          setLocale(next);
          if (window.location.pathname === "/" || window.location.pathname === "/fr") {
            window.location.assign(next === "fr" ? "/fr" : "/");
          }
        }}
        aria-label={locale === "fr" ? "Langue" : "Language"}
        className={`cursor-pointer appearance-none bg-transparent pr-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-inherit outline-none ${theme === "light" ? "[&>option]:bg-white [&>option]:text-[#18221b]" : "[&>option]:bg-[#101311] [&>option]:text-white"}`}
      >
        {LANDING_LOCALES.map((code) => <option key={code} value={code}>{code}</option>)}
      </select>
      <ChevronDown size={11} strokeWidth={1.8} aria-hidden />
    </label>
  );
}
