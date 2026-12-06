"use client";

import { FadeIn } from "@/components/landing/motion";

const brands = [
  { name: "Shopify", src: "/logos/shopify.svg" },
  { name: "TikTok Shop", src: "/logos/tiktok.svg" },
  { name: "Walmart", src: "/logos/walmart.svg" },
];

export function TrustBar() {
  return (
    <section id="canaux" className="relative z-10 -mt-5 overflow-hidden border-y border-white/[0.07] bg-[#080a09]/95 py-5 backdrop-blur-xl">
      <FadeIn className="relative mx-auto max-w-[1000px] px-5 text-center">
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 sm:gap-x-16">
          {brands.map((brand) => (
            <div key={brand.name} className="flex items-center gap-3 text-white/55">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={brand.src} alt="" className="h-6 w-6 invert opacity-65 sm:h-7 sm:w-7" />
              <span className="text-sm font-medium tracking-tight text-white/50 sm:text-base">{brand.name}</span>
            </div>
          ))}
        </div>
      </FadeIn>
    </section>
  );
}
