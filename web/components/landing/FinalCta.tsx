"use client";

import { FadeIn } from "@/components/landing/motion";
import { HeroBackdrop } from "@/components/landing/HeroBackdrop";
import { HardLink } from "@/components/landing/HardLink";
import { useLandingCopy } from "@/components/landing/LandingLocale";

export function FinalCTA() {
  const t = useLandingCopy();

  return (
    <section className="relative overflow-hidden px-5 py-16 sm:py-20 lg:py-24">
      <FadeIn className="relative isolate mx-auto flex min-h-[300px] max-w-[1120px] flex-col items-center justify-center overflow-hidden border border-white/[0.08] bg-[#031b12] px-6 py-12 text-center sm:min-h-[330px] sm:px-12">
        <HeroBackdrop dim />
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_55%,rgba(34,197,94,0.12),transparent_62%)]" />
        <div aria-hidden className="pointer-events-none absolute -left-[110px] top-[-150px] -z-10 h-[300px] w-[300px] rounded-full border-[18px] border-[#22c55e]/35 shadow-[0_0_55px_rgba(34,197,94,0.24)] sm:-left-[125px] sm:top-[-170px] sm:h-[350px] sm:w-[350px]" />
        <div aria-hidden className="pointer-events-none absolute -right-[115px] bottom-[-175px] -z-10 h-[320px] w-[320px] rounded-full border-[18px] border-[#22c55e]/35 shadow-[0_0_55px_rgba(34,197,94,0.24)] sm:-right-[135px] sm:bottom-[-195px] sm:h-[370px] sm:w-[370px]" />
        <h2 className="max-w-[700px] font-poppins text-[2rem] font-semibold leading-[1.08] tracking-[-0.045em] text-white sm:text-[2.8rem]">{t.finalCta.title.includes("personalized orders?") ? <>Ready to streamline<br />personalized orders?</> : t.finalCta.title}</h2>
        <p className="mt-3 max-w-full text-[11px] leading-relaxed text-white/75 sm:text-[13px]">{t.finalCta.body.includes("connect the customer") ? <>Get started with CustomifyPro and connect<br />the customer experience to your workshop workflow.</> : t.finalCta.body}</p>
        <HardLink href="/signup" className="landing-cta mt-6 inline-flex h-10 items-center justify-center rounded-md px-5 text-[11px] font-semibold">{t.hero.trial}</HardLink>
      </FadeIn>
    </section>
  );
}
