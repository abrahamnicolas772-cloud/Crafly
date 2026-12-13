"use client";

import { FadeIn } from "@/components/landing/motion";
import { HardLink } from "@/components/landing/HardLink";
import { useAppCopy, useLandingCopy } from "@/components/landing/LandingLocale";
import { Check, CircleDot, Hexagon, Layers3 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const plans = [
  { id: "starter" as const, name: "Starter", label: "CORE", price: 14.99, Icon: CircleDot },
  { id: "pro" as const, name: "Pro", label: "OVERDRIVE", price: 39.99, popular: true, Icon: Layers3 },
  { id: "scale" as const, name: "Scale", label: "TEAM", price: 119.99, Icon: Hexagon },
];

function PricingGlow() {
  return <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(34,197,94,0.11),transparent_58%)]" />;
}

export function Pricing({ checkout = false }: { checkout?: boolean }) {
  const t = useLandingCopy();
  const app = useAppCopy();
  const [annual, setAnnual] = useState(false);

  return (
    <section id="tarifs" className="relative scroll-mt-20 overflow-hidden py-20 sm:py-24 lg:py-28">
      <PricingGlow />
      <div className="relative mx-auto max-w-[1100px] px-5 sm:px-8">
        <FadeIn className="mx-auto mb-9 max-w-xl text-center sm:mb-10">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#4ade80]">{t.pricing.kicker}</p>
          <h2 className="font-poppins text-[2rem] font-semibold leading-tight tracking-[-0.04em] text-white sm:text-[2.65rem]">{t.pricing.title}</h2>
        </FadeIn>

        <FadeIn className="mb-12 flex justify-center sm:mb-14">
          <div className="inline-flex items-center gap-1 border border-white/[0.1] bg-[#090d0b] p-1.5 shadow-[0_10px_36px_rgba(0,0,0,0.2)]">
            <button type="button" onClick={() => setAnnual(false)} aria-pressed={!annual} className={`min-w-[112px] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition ${!annual ? "bg-[#22c55e] text-[#04120a] shadow-[0_4px_18px_rgba(34,197,94,0.2)]" : "text-white/45 hover:text-white"}`}>{t.pricing.monthly}</button>
            <button type="button" onClick={() => setAnnual(true)} aria-pressed={annual} className={`min-w-[112px] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition ${annual ? "bg-[#22c55e] text-[#04120a] shadow-[0_4px_18px_rgba(34,197,94,0.2)]" : "text-white/45 hover:text-white"}`}>{t.pricing.annual}</button>
          </div>
        </FadeIn>

        <div className="grid items-stretch gap-6 pt-5 md:grid-cols-3 md:gap-3 lg:gap-5">
          {plans.map((plan, index) => {
            const popular = Boolean(plan.popular);
            const Icon = plan.Icon;
            const annualTotal = plan.price * 12;
            const checkoutHref = `/checkout?plan=${plan.id}${annual ? "&billing=annual" : ""}`;

            return (
              <FadeIn key={plan.id} delay={index * 0.06} className="h-full">
                <article className={`relative flex h-full min-h-[354px] flex-col border px-5 pb-5 pt-8 text-center transition duration-300 sm:px-6 sm:pb-6 ${popular ? "z-10 border-[#4ade80]/45 bg-[linear-gradient(180deg,#15271b_0%,#101a13_55%,#0b120d_100%)] shadow-[0_24px_85px_rgba(34,197,94,0.14)] md:-mt-4 md:min-h-[390px] md:pb-7" : "border-white/[0.1] bg-[linear-gradient(180deg,#0d1410_0%,#090f0c_100%)] shadow-[0_18px_60px_rgba(0,0,0,0.25)]"}`}>
                  <span className={`absolute -top-6 left-1/2 grid h-12 w-12 -translate-x-1/2 place-items-center rounded-full border shadow-[0_0_24px_rgba(34,197,94,0.16)] ${popular ? "border-[#9ddd5c]/40 bg-[#15271b] text-[#a5ed61]" : "border-[#4ade80]/25 bg-[#0c1710] text-[#4ade80]"}`}>
                    <Icon size={19} strokeWidth={1.7} />
                  </span>

                  <div className="mt-1">
                    <span className={`inline-flex border px-2.5 py-1 text-[8px] font-semibold tracking-[0.22em] ${popular ? "border-[#a5ed61]/35 text-[#b2f477]" : "border-[#4ade80]/25 text-[#75d99a]"}`}>{plan.label}</span>
                    {popular ? <span className="ml-2 text-[8px] font-medium uppercase tracking-[0.12em] text-white/45">{t.pricing.popular}</span> : null}
                  </div>

                  <div className="mt-4 flex items-start justify-center gap-1.5">
                    <span className={`text-[3.15rem] font-semibold leading-none tracking-[-0.065em] sm:text-[3.5rem] ${popular ? "text-[#b5f76e]" : "text-white"}`}>${plan.price}</span>
                    <span className="pt-1 text-[9px] font-medium uppercase leading-tight text-white/45">{t.pricing.month}</span>
                  </div>
                  {annual ? <p className="mt-1 text-[9px] text-white/40">${annualTotal} {t.pricing.annualTotal}</p> : <p className="mt-1 text-[10px] text-white/45">{plan.name}</p>}

                  <ul className="mt-6 flex-1 space-y-3 text-left">
                    {app.plans[plan.id].map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-[10px] leading-relaxed text-white/65 sm:text-[11px]">
                        <span className="mt-0.5 grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full bg-[#22c55e]/15 text-[#4ade80]"><Check size={9} strokeWidth={2.5} /></span>
                        {item}
                      </li>
                    ))}
                  </ul>

                  {checkout ? (
                    <Link href={checkoutHref} className={`mt-6 inline-flex h-10 w-full items-center justify-center gap-2 border text-[10px] font-semibold uppercase tracking-[0.1em] transition ${popular ? "border-[#4ade80]/40 bg-[#22c55e]/15 text-[#b5f76e] hover:bg-[#22c55e]/25" : "border-[#4ade80]/20 bg-[#101a13] text-white/85 hover:border-[#4ade80]/40 hover:bg-[#15251a]"}`}>
                      <span>{t.pricing.choose} {plan.name}</span>
                    </Link>
                  ) : (
                    <HardLink href="/signup" className={`mt-6 inline-flex h-10 w-full items-center justify-center gap-2 border text-[10px] font-semibold uppercase tracking-[0.1em] transition ${popular ? "border-[#4ade80]/40 bg-[#22c55e]/15 text-[#b5f76e] hover:bg-[#22c55e]/25" : "border-[#4ade80]/20 bg-[#101a13] text-white/85 hover:border-[#4ade80]/40 hover:bg-[#15251a]"}`}>
                      <span>{t.pricing.start}</span>
                    </HardLink>
                  )}
                </article>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
