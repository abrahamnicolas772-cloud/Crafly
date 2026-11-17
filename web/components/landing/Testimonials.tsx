"use client";

import { FadeIn } from "@/components/landing/motion";
import { useLandingCopy } from "@/components/landing/LandingLocale";
import { SectionWash } from "@/components/landing/SectionWash";
import { SpotlightCard } from "@/components/landing/SpotlightCard";

const FACES = [
  { src: "/brand/trust/01.jpg", alt: "Léa" },
  { src: "/brand/trust/02.jpg", alt: "Marc" },
  { src: "/brand/trust/03.jpg", alt: "Sofia" },
] as const;

function Stars() {
  return (
    <span className="flex items-center gap-0.5 text-[#E11D48]" aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" className="h-3.5 w-3.5 fill-current">
          <path d="M10 1.5 12.47 7.1l6.13.52-4.66 4.02 1.4 5.96L10 14.7 4.66 17.6l1.4-5.96L1.4 7.62l6.13-.52L10 1.5Z" />
        </svg>
      ))}
    </span>
  );
}

export function Testimonials() {
  const t = useLandingCopy();

  return (
    <section id="temoignages" className="relative scroll-mt-20 overflow-hidden py-20 lg:py-28">
      <SectionWash intensity={0.16} at="72% 38%" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 50% 55% at 18% 70%, rgba(225,29,72,0.14), transparent 70%)",
        }}
      />
      <div className="relative mx-auto max-w-[1120px] px-5">
        <FadeIn className="mb-14 text-center">
          <p className="mb-3 text-[11px] uppercase tracking-[0.22em] text-[#E11D48]">{t.testimonials.kicker}</p>
          <h2 className="font-poppins whitespace-nowrap text-[clamp(1.15rem,3.2vw,2.5rem)] font-bold tracking-tight text-white">
            {t.testimonials.title}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-white/50">{t.testimonials.sub}</p>
        </FadeIn>

        <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {t.testimonials.items.map((item, i) => (
            <FadeIn key={item.name} delay={i * 0.05} className="h-full">
              <SpotlightCard className="flex h-full min-h-[280px] flex-col justify-between rounded-2xl p-6">
                <div>
                  <Stars />
                  <p className="relative mt-5 text-[15px] leading-relaxed text-white/85">
                    <span
                      aria-hidden
                      className="absolute -left-0.5 -top-6 font-serif text-5xl leading-none text-[#E11D48]/25"
                    >
                      “
                    </span>
                    <span className="relative">{item.quote}</span>
                  </p>
                </div>
                <Person index={i} name={item.name} role={item.role} channel={item.channel} />
              </SpotlightCard>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

function Person({
  index,
  name,
  role,
  channel,
}: {
  index: number;
  name: string;
  role: string;
  channel: string;
}) {
  const face = FACES[index] ?? FACES[0];
  return (
    <div className="mt-8 flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={face.src}
        alt=""
        width={40}
        height={40}
        className="h-10 w-10 rounded-full object-cover ring-2 ring-white/15"
      />
      <div className="min-w-0 text-left">
        <p className="truncate whitespace-nowrap text-[14px] font-medium text-white">{name}</p>
        <p className="truncate whitespace-nowrap text-[12px] text-white/45">{role}</p>
      </div>
      <span className="ml-auto shrink-0 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-white/55">
        {channel}
      </span>
    </div>
  );
}
