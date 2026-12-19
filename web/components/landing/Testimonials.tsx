"use client";

import { FadeIn } from "@/components/landing/motion";
import { HeroBackdrop } from "@/components/landing/HeroBackdrop";
import { useLandingCopy } from "@/components/landing/LandingLocale";

const FACES = [
  { src: "/brand/trust/01.jpg", alt: "Léa" },
  { src: "/brand/trust/02.jpg", alt: "Marc" },
  { src: "/brand/trust/03.jpg", alt: "Sofia" },
] as const;

export function Testimonials() {
  const t = useLandingCopy();

  return (
    <section id="temoignages" className="relative isolate scroll-mt-20 overflow-hidden border-y border-white/[0.06] bg-[#031b12] py-20 sm:py-24 lg:py-28">
      <HeroBackdrop dim />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(34,197,94,0.09),transparent_62%)]" />
      <div className="relative mx-auto max-w-[1120px] px-5 sm:px-8">
        <FadeIn className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
          <h2 className="relative left-1/2 w-max max-w-[95vw] -translate-x-1/2 font-poppins text-[2rem] font-semibold leading-tight tracking-[-0.04em] text-white sm:text-[2.65rem]">{t.testimonials.title}</h2>
          <p className="mx-auto mt-3 max-w-xl text-[12px] leading-relaxed text-white/45 sm:text-[13px]">{t.testimonials.sub}</p>
        </FadeIn>

        <div className="grid items-stretch gap-3 md:grid-cols-3 md:gap-4">
          {t.testimonials.items.slice(0, 3).map((item, index) => {
            const face = FACES[index] ?? FACES[0];
            return (
              <FadeIn key={item.name} delay={index * 0.06} className="h-full">
                <article className="flex h-full min-h-[218px] flex-col justify-between border border-white/[0.08] bg-[linear-gradient(180deg,#0d1410_0%,#090f0c_100%)] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.22)] transition hover:-translate-y-1 hover:border-[#4ade80]/25 sm:p-6">
                  <p className="text-[13px] leading-[1.55] text-white/75 sm:text-[14px]">“{item.quote}”</p>
                  <div className="mt-6 flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={face.src} alt={face.alt} width={44} height={44} className="h-11 w-11 shrink-0 rounded-full border border-white/10 object-cover" />
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-semibold text-white/90">{item.name}</p>
                      <p className="mt-0.5 truncate text-[10px] text-white/40">{item.role}</p>
                    </div>
                  </div>
                </article>
              </FadeIn>
            );
          })}
        </div>

        <div className="mt-7 flex items-center justify-center gap-2" aria-hidden>
          <span className="h-2 w-2 rounded-full bg-[#4ade80]" />
          <span className="h-2 w-2 rounded-full bg-white/20" />
        </div>
      </div>
    </section>
  );
}
