"use client";

import { FadeIn } from "@/components/landing/motion";
import { HardLink } from "@/components/landing/HardLink";
import { useLandingCopy, useLandingLocale } from "@/components/landing/LandingLocale";
import { faqCopy } from "@/lib/landing-copy";
import { ArrowUpRight, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

export function FAQ() {
  const t = useLandingCopy();
  const { locale } = useLandingLocale();
  const questions = faqCopy[locale].slice(0, 4);
  const [openItems, setOpenItems] = useState<Set<number>>(() => new Set([0, 1, 2, 3]));

  const toggleItem = (index: number) => {
    setOpenItems((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  return (
    <section id="faq" className="relative scroll-mt-20 overflow-hidden border-y border-white/[0.06] bg-[#080a09] py-20 sm:py-24 lg:py-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_5%_55%,rgba(34,197,94,0.08),transparent_40%)]" />
      <div className="relative mx-auto grid max-w-[1200px] gap-8 px-5 sm:px-8 lg:grid-cols-[0.88fr_1.12fr] lg:gap-14">
        <FadeIn className="flex flex-col justify-center">
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#4ade80]">FAQ</p>
          <h2 className="max-w-[460px] font-poppins text-[2.25rem] font-semibold leading-[1.06] tracking-[-0.045em] text-white sm:text-[2.8rem]">{t.faq.title}</h2>
          <p className="mt-4 max-w-[440px] text-[13px] leading-relaxed text-white/50 sm:text-[14px]">{t.faq.subtitle}</p>

          <div className="mt-8 border border-[#4ade80]/20 bg-[linear-gradient(145deg,#102319_0%,#0b130e_100%)] p-5 sm:mt-9 sm:p-6">
            <h3 className="text-[15px] font-semibold tracking-tight text-white sm:text-base">{t.faq.contactTitle}</h3>
            <p className="mt-2 text-[11px] leading-relaxed text-white/50 sm:text-[12px]">{t.faq.contactBody}</p>
            <HardLink href="/#contact" className="landing-cta mt-5 inline-flex h-9 items-center gap-2 rounded-md px-4 text-[11px] font-semibold">
              <span>{t.faq.contactCta}</span><ArrowUpRight size={13} />
            </HardLink>
          </div>
        </FadeIn>

        <div className="space-y-2.5">
          {questions.map((item, index) => {
            const isOpen = openItems.has(index);
            return (
              <FadeIn key={item.q} delay={index * 0.04}>
                <article className={`border transition-colors ${isOpen ? "border-[#4ade80]/20 bg-[linear-gradient(180deg,#101a13_0%,#0b120d_100%)]" : "border-white/[0.08] bg-[#0c100d] hover:border-white/[0.14]"}`}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left sm:px-5 sm:py-4"
                    onClick={() => toggleItem(index)}
                    aria-expanded={isOpen}
                  >
                    <span className="text-[12px] font-medium text-white/90 sm:text-[13px]">{item.q}</span>
                    <span className="grid h-6 w-6 shrink-0 place-items-center border border-white/[0.09] bg-white/[0.025] text-[#4ade80]">
                      {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </span>
                  </button>
                  {isOpen ? <p className="max-w-[560px] px-4 pb-4 text-[10px] leading-relaxed text-white/50 sm:px-5 sm:text-[11px]">{item.a}</p> : null}
                </article>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
