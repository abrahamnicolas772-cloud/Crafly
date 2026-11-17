"use client";

import { useLandingCopy } from "@/components/landing/LandingLocale";

const FACES = [
  { src: "/brand/trust/01.jpg", alt: "Léa" },
  { src: "/brand/trust/02.jpg", alt: "Marc" },
  { src: "/brand/trust/03.jpg", alt: "Sofia" },
  { src: "/brand/trust/04.jpg", alt: "Noah" },
] as const;

function Stars() {
  return (
    <span className="flex items-center gap-0.5 text-[#E11D48]" aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" className="h-2.5 w-2.5 fill-current">
          <path d="M10 1.5 12.47 7.1l6.13.52-4.66 4.02 1.4 5.96L10 14.7 4.66 17.6l1.4-5.96L1.4 7.62l6.13-.52L10 1.5Z" />
        </svg>
      ))}
    </span>
  );
}

export function HeroTrust() {
  const t = useLandingCopy();
  return (
    <div className="relative z-10 mx-auto flex items-center justify-center gap-2.5">
      <div className="flex -space-x-2">
        {FACES.map((face) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={face.src}
            src={face.src}
            alt={face.alt}
            width={28}
            height={28}
            className="h-7 w-7 rounded-full object-cover ring-2 ring-[#0a0002]"
          />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Stars />
        <p className="text-[12px] font-medium tracking-tight text-white/55">
          {t.hero.trusted} <span className="text-white/80">300+</span>
        </p>
      </div>
    </div>
  );
}
