"use client";

import { FadeIn } from "@/components/landing/motion";
import { useLandingCopy } from "@/components/landing/LandingLocale";
import { SectionWash } from "@/components/landing/SectionWash";

const brands = [
  { name: "Shopify", src: "/logos/shopify.svg" },
  { name: "TikTok Shop", src: "/logos/tiktok.svg" },
  { name: "Walmart", src: "/logos/walmart.svg" },
];

export function TrustBar() {
  const t = useLandingCopy();
  return (
    <section className="relative overflow-hidden py-16">
      <SectionWash intensity={0.16} />
      <FadeIn className="relative mx-auto max-w-[1120px] px-5 text-center">
        <p className="mb-12 text-[15px] text-white/45">{t.trust}</p>
        <div className="flex flex-wrap items-center justify-center gap-x-16 gap-y-10 sm:gap-x-28">
          {brands.map((brand) => (
            <div key={brand.name} className="flex items-center gap-5 text-white/80">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={brand.src} alt="" className="h-16 w-16 invert sm:h-20 sm:w-20" />
              <span className="text-2xl font-medium tracking-tight sm:text-3xl">{brand.name}</span>
            </div>
          ))}
        </div>
      </FadeIn>
    </section>
  );
}
