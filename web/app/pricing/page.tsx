"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { LanguageToggle } from "@/components/landing/LanguageToggle";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { Pricing } from "@/components/landing/Pricing";
import Link from "next/link";

export default function PricingPage() {
  const t = useAppCopy();
  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#070a08] text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 50% 40% at 50% 0%, rgba(34,197,94,0.22), transparent 55%)",
        }}
      />
      <div className="relative mx-auto flex max-w-[1120px] items-center justify-between px-5 py-6">
        <Link href="/" className="inline-flex items-center" aria-label="CustomifyPro">
          <BrandLogo heightClass="h-8" />
        </Link>
        <div className="flex items-center gap-3">
          <LanguageToggle />
          <p className="text-xs text-white/40">{t.pricingPage.kicker}</p>
        </div>
      </div>
      <Pricing checkout />
    </main>
  );
}
