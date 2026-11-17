"use client";

import { FadeIn } from "@/components/landing/motion";

const steps = [
  {
    n: "01",
    title: "Le client personnalise",
    body: "Il upload une photo et un texte. Le preview Canvas lui montre le résultat avant l’achat.",
  },
  {
    n: "02",
    title: "La commande arrive",
    body: "Shopify, TikTok Shop ou Walmart pousse la commande dans votre console. Rien à ressaisir.",
  },
  {
    n: "03",
    title: "L’atelier produit",
    body: "Le fichier HD est prêt. Gravure, broderie, impression — sans attendre un opérateur.",
  },
];

export function HowItWorks() {
  return (
    <section id="docs" className="relative scroll-mt-20 overflow-hidden py-20 lg:py-28">
      <div className="pointer-events-none absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/steps-bg.jpg"
          alt=""
          className="h-full w-full scale-105 object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#0a0002]/72" />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 70% 80% at 50% 45%, rgba(225,29,72,0.22), transparent 68%), linear-gradient(180deg, rgba(10,0,2,0.72) 0%, rgba(10,0,2,0.48) 42%, rgba(10,0,2,0.82) 100%)",
          }}
        />
      </div>
      <div className="relative mx-auto max-w-[1120px] px-5 text-center">
        <FadeIn className="mx-auto mb-16 max-w-2xl">
          <h2 className="text-[2rem] font-bold tracking-tight text-white sm:text-[2.5rem]">
            Trois étapes. Zéro friction.
          </h2>
        </FadeIn>
        <div className="grid gap-4 pt-2 lg:grid-cols-3 lg:gap-6">
          {steps.map((step, i) => (
            <FadeIn key={step.n} delay={i * 0.06}>
              <div className="rounded-2xl border border-white/[0.08] bg-[#0a0002]/45 px-5 py-8 backdrop-blur-md">
                <p className="mb-4 text-[13px] text-[#E11D48]">{step.n}</p>
                <h3 className="mb-2 text-lg font-normal text-white">{step.title}</h3>
                <p className="mx-auto max-w-xs text-[14px] leading-relaxed text-white/60">{step.body}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}
