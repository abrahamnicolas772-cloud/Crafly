"use client";

import { FadeIn } from "@/components/landing/motion";
import { HardLink } from "@/components/landing/HardLink";
import { SectionWash } from "@/components/landing/SectionWash";
import { Check } from "lucide-react";

const plans = [
  {
    name: "Starter",
    price: "14.99",
    items: ["300 commandes / mois", "Shopify uniquement", "Widget + stockage", "Support email"],
  },
  {
    name: "Pro",
    price: "39.99",
    popular: true,
    items: ["1 500 commandes / mois", "1 canal au choix", "Shopify, TikTok Shop ou Walmart", "Dashboard admin", "Fichiers atelier HD"],
  },
  {
    name: "Scale",
    price: "119.99",
    items: ["Commandes illimitées", "Tous les canaux sans limite", "Support prioritaire", "Onboarding dédié"],
  },
];

export function Pricing() {
  return (
    <section id="tarifs" className="relative scroll-mt-20 overflow-hidden py-20 lg:py-28">
      <SectionWash intensity={0.18} at="50% 45%" />
      <div className="relative mx-auto max-w-[1120px] px-5 text-center">
        <FadeIn className="mx-auto mb-16 max-w-2xl">
          <h2 className="text-[2rem] font-normal tracking-tight text-white sm:text-[2.5rem]">
            Simple, transparent, sans surprise.
          </h2>
        </FadeIn>
        <div className="grid gap-3 lg:grid-cols-3">
          {plans.map((plan, i) => (
            <FadeIn key={plan.name} delay={i * 0.05}>
              <div
                className={`flex h-full flex-col items-center rounded-2xl border p-7 ${
                  plan.popular ? "border-[#E11D48]/50 bg-[#E11D48]/[0.07]" : "border-white/[0.08] bg-transparent"
                }`}
              >
                <p className="text-[13px] text-white/50">{plan.name}</p>
                <p className="mt-3 text-[2.6rem] font-normal tracking-tight text-white">
                  ${plan.price}
                  <span className="text-sm text-white/35"> / mois</span>
                </p>
                {plan.popular ? (
                  <p className="mt-2 text-[12px] text-[#E11D48]">Le plus choisi</p>
                ) : (
                  <p className="mt-2 text-[12px] text-transparent">.</p>
                )}
                <ul className="mt-8 flex-1 space-y-2.5 text-[13px] text-white/50">
                  {plan.items.map((item) => (
                    <li key={item} className="flex items-center justify-center gap-2">
                      <Check className="h-3.5 w-3.5 shrink-0 text-white/35" />
                      {item}
                    </li>
                  ))}
                </ul>
                <HardLink
                  href="/signup"
                  className={`btn-glass mt-8 h-10 w-full text-[13px] font-medium ${
                    plan.popular ? "btn-glass-primary" : "btn-glass-secondary"
                  }`}
                >
                  <span>Commencer</span>
                </HardLink>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
