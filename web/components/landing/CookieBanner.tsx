"use client";

import { useLandingCopy } from "@/components/landing/LandingLocale";
import { COOKIE_CONSENT_KEY, parseCookieConsent, type CookieConsent } from "@/lib/cookie-consent";
import { readStore, writeStore } from "@/lib/browser-store";
import { Cookie } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export function CookieBanner() {
  const t = useLandingCopy();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const stored = readStore<CookieConsent | null>(COOKIE_CONSENT_KEY, null, parseCookieConsent);
    if (!stored) setVisible(true);
  }, []);

  function choose(next: CookieConsent) {
    writeStore(COOKIE_CONSENT_KEY, next);
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] p-4 sm:p-5">
      <div
        role="dialog"
        aria-labelledby="cookie-title"
        className="pointer-events-auto mx-auto flex max-w-[1120px] flex-col gap-4 rounded-2xl border border-white/10 bg-[#0a0002]/88 p-4 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:flex-row sm:items-center sm:gap-6 sm:p-5"
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#E11D48]/35 bg-[#E11D48]/15 text-[#E11D48]">
            <Cookie className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <p id="cookie-title" className="font-poppins text-[15px] font-semibold text-white">
              {t.cookies.title}
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-white/55">
              {t.cookies.body}{" "}
              <Link href="/cookies" className="text-white/80 underline decoration-white/25 underline-offset-2 hover:text-white">
                {t.cookies.more}
              </Link>
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => choose("necessary")}
            className="btn-glass btn-glass-secondary h-10 px-4 text-[13px] font-medium"
          >
            <span>{t.cookies.reject}</span>
          </button>
          <button
            type="button"
            onClick={() => choose("all")}
            className="btn-glass btn-glass-primary h-10 px-4 text-[13px] font-semibold"
          >
            <span>{t.cookies.accept}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
