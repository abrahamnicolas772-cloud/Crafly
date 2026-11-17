"use client";

import { FadeIn } from "@/components/landing/motion";

const brands = ["Shopify", "TikTok Shop", "Walmart Marketplace"];

export function Logos() {
  return (
    <section className="px-4 py-16">
      <FadeIn className="mx-auto max-w-5xl text-center">
        <p className="mb-8 text-xs font-semibold uppercase tracking-[0.2em] text-[#A1A1AA]">
          Ils nous font confiance
        </p>
        <div className="flex flex-wrap items-center justify-center gap-10 text-xl font-bold tracking-tight text-white/50">
          {brands.map((b) => (
            <span key={b}>{b}</span>
          ))}
        </div>
      </FadeIn>
    </section>
  );
}
