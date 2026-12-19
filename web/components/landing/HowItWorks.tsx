"use client";

import { FadeIn } from "@/components/landing/motion";
import { useLandingCopy } from "@/components/landing/LandingLocale";
import { ArrowRight } from "lucide-react";

export function HowItWorks() {
  const t = useLandingCopy();
  const steps = [
    { n: "01", title: t.steps.oneTitle, body: t.steps.oneBody },
    { n: "02", title: t.steps.twoTitle, body: t.steps.twoBody },
    { n: "03", title: t.steps.threeTitle, body: t.steps.threeBody },
    { n: "04", title: t.steps.fourTitle, body: t.steps.fourBody },
  ];

  return (
    <section id="docs" className="relative scroll-mt-20 overflow-hidden border-y border-white/[0.06] bg-[#031b12] py-16 text-white sm:py-20 lg:py-[92px]">
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-24 h-[360px] w-[360px] rounded-full border-[26px] border-[#0e1711] sm:right-[10%] sm:top-[-150px] sm:h-[460px] sm:w-[460px] sm:border-[34px]">
        <div className="absolute inset-[22%] rounded-full border-[20px] border-[#0b130e] sm:border-[26px]" />
        <div className="absolute inset-[43%] rounded-full bg-[#0b130e]" />
      </div>
      <div className="absolute right-4 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-2 text-[8px] font-semibold tracking-[0.16em] text-[#9daab7] [writing-mode:vertical-rl] lg:flex" aria-hidden>
        <span className="flex gap-1">•••</span><span>4 ÉTAPES</span><span>•••</span>
      </div>

      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <FadeIn className="mx-auto mb-12 max-w-[560px] text-center sm:mb-14">
          <h2 className="font-poppins text-[2.25rem] font-bold leading-[1.05] tracking-[-0.045em] text-white sm:text-[2.8rem]">{t.steps.title}</h2>
          <p className="relative left-1/2 mt-3 w-max max-w-[90vw] -translate-x-1/2 text-[12px] leading-relaxed text-white/50 sm:whitespace-nowrap sm:text-[13px]">{t.steps.subtitle}</p>
        </FadeIn>

        <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-7">
          {steps.map((step, index) => (
            <FadeIn key={step.n} delay={index * 0.06}>
              <article className="relative min-h-[110px] border-t border-white/[0.1] pt-4 sm:min-h-[132px] sm:border-t-0 sm:pt-0">
                {index < steps.length - 1 ? <ArrowRight size={18} strokeWidth={1.35} className="absolute right-0 top-[8px] hidden text-[#4ade80]/70 lg:block" aria-hidden /> : null}
                <p className="font-poppins text-[2rem] font-semibold leading-none tracking-[-0.055em] text-[#4ade80] sm:text-[2.35rem]">{step.n}</p>
                <h3 className="mt-3 max-w-[200px] text-[14px] font-semibold leading-[1.2] tracking-[-0.02em] text-white sm:text-[15px]">{step.title}</h3>
                <p className="mt-2 max-w-[230px] text-[11px] leading-relaxed text-white/45 sm:text-[12px]">{step.body}</p>
              </article>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
