"use client";

import { FadeIn } from "@/components/landing/motion";
import { HardLink } from "@/components/landing/HardLink";
import { useAppCopy, useLandingCopy } from "@/components/landing/LandingLocale";
import { Check } from "lucide-react";
import Link from "next/link";

const plans = [
  { id: "starter" as const, name: "Starter", price: "29" },
  { id: "pro" as const, name: "Pro", price: "59", popular: true },
  { id: "scale" as const, name: "Scale", price: "119" },
];

function PricingGlass() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 50% 18%, rgba(225,29,72,0.38), transparent 58%), radial-gradient(ellipse 50% 45% at 12% 40%, rgba(190,18,60,0.28), transparent 55%), radial-gradient(ellipse 55% 50% at 88% 35%, rgba(225,29,72,0.22), transparent 52%)",
        }}
      />
      <div
        className="hero-quadrille absolute inset-0"
        style={{
          maskImage: "radial-gradient(ellipse 90% 85% at 50% 48%, black, transparent 82%)",
          WebkitMaskImage: "radial-gradient(ellipse 90% 85% at 50% 48%, black, transparent 82%)",
        }}
      />
      <div className="hero-noise absolute inset-0" />
    </div>
  );
}

export function Pricing({ checkout = false }: { checkout?: boolean }) {
  const t = useLandingCopy();
  const app = useAppCopy();
  return (
    <section id="tarifs" className="relative scroll-mt-20 overflow-hidden py-24 lg:py-32">
      <PricingGlass />
      <div className="relative mx-auto max-w-[1120px] px-5 text-center">
        <FadeIn className="mx-auto mb-16 max-w-2xl">
          <h2 className="font-poppins text-[2rem] font-bold tracking-tight text-white sm:text-[2.5rem]">
            {t.pricing.title}
          </h2>
        </FadeIn>
        <div className="grid items-stretch gap-4 lg:grid-cols-3 lg:gap-5 lg:items-center">
          {plans.map((plan, i) => {
            const popular = Boolean(plan.popular);
            return (
              <FadeIn key={plan.name} delay={i * 0.05}>
                <div
                  className={`relative flex h-full flex-col items-center rounded-2xl border p-8 backdrop-blur-xl ${
                    popular
                      ? "z-10 border-[#E11D48]/55 bg-[#E11D48]/[0.12] shadow-[0_24px_80px_rgba(225,29,72,0.28)] lg:min-h-[460px] lg:-translate-y-3 lg:scale-[1.04]"
                      : "border-white/[0.1] bg-white/[0.04] shadow-[0_16px_50px_rgba(0,0,0,0.28)]"
                  }`}
                >
                  {popular ? (
                    <span className="absolute -top-3 rounded-full border border-[#E11D48]/40 bg-[#E11D48] px-3 py-1 text-[11px] font-semibold text-white">
                      {t.pricing.popular}
                    </span>
                  ) : null}
                  <p className="text-[13px] font-medium uppercase tracking-[0.16em] text-white/50">{plan.name}</p>
                  <p className="mt-4 text-[3rem] font-semibold tracking-tight text-white">
                    ${plan.price}
                    <span className="text-sm font-normal text-white/40"> {t.pricing.month}</span>
                  </p>
                  <ul className="mt-8 flex-1 space-y-3 text-[14px] text-white/60">
                    {app.plans[plan.id].map((item) => (
                      <li key={item} className="flex items-center justify-center gap-2">
                        <Check className={`h-4 w-4 shrink-0 ${popular ? "text-[#E11D48]" : "text-white/40"}`} />
                        {item}
                      </li>
                    ))}
                  </ul>
                  {checkout ? (
                    <Link
                      href={`/checkout?plan=${plan.id}`}
                      className={`btn-glass mt-8 h-11 w-full text-[14px] font-semibold ${
                        popular ? "btn-glass-primary" : "btn-glass-secondary"
                      }`}
                    >
                      <span>{t.pricing.choose} {plan.name}</span>
                    </Link>
                  ) : (
                    <HardLink
                      href="/signup"
                      className={`btn-glass mt-8 h-11 w-full text-[14px] font-semibold ${
                        popular ? "btn-glass-primary" : "btn-glass-secondary"
                      }`}
                    >
                      <span>{t.pricing.start}</span>
                    </HardLink>
                  )}
                </div>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
