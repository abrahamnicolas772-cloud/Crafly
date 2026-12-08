"use client";

import { HardLink } from "@/components/landing/HardLink";
import { HeroConsole } from "@/components/landing/HeroConsole";
import { HeroTrust } from "@/components/landing/HeroTrust";
import { FadeIn } from "@/components/landing/motion";

function HeroGlass() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 50% 18%, rgba(225,29,72,0.38), transparent 58%), radial-gradient(ellipse 50% 45% at 12% 40%, rgba(190,18,60,0.28), transparent 55%), radial-gradient(ellipse 55% 50% at 88% 35%, rgba(225,29,72,0.22), transparent 52%)",
        }}
      />
      <div className="hero-quadrille absolute inset-0" />
      <div className="hero-noise absolute inset-0" />
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden px-5 pb-16 pt-7 sm:pt-8">
      <HeroGlass />
      <HeroTrust />
      <FadeIn immediate className="relative mx-auto mt-6 max-w-[980px] text-center sm:mt-8">
        <h1 className="text-[2.7rem] font-medium leading-[1.04] tracking-[-0.045em] text-white sm:text-6xl lg:text-[4.85rem]">
          CustomifyPro est votre agent{" "}
          <span className="whitespace-nowrap">de production pour les</span>{" "}
          <span className="whitespace-nowrap text-[#E11D48]">produits personnalisés</span>.
        </h1>
        <p className="mx-auto mt-8 max-w-none text-lg leading-relaxed text-white/55 lg:whitespace-nowrap lg:text-xl">
          Shopify, TikTok Shop, Walmart.
          <br className="lg:hidden" /> Chaque commande devient un fichier sans travail manuel.
        </p>
        <div className="relative z-10 mx-auto mt-10 grid w-full max-w-[760px] grid-cols-3 gap-3">
          <HardLink href="/signup" className="btn-glass btn-glass-secondary h-12 w-full px-4 text-[15px] font-medium">
            <span>Essai gratuit</span>
          </HardLink>
          <HardLink href="/studio" className="btn-glass btn-glass-primary h-12 w-full px-4 text-[15px] font-semibold">
            <span>Ouvrir le studio</span>
          </HardLink>
          <HardLink href="/#tarifs" className="btn-glass btn-glass-secondary h-12 w-full px-4 text-[15px] font-medium">
            <span>Voir les tarifs</span>
          </HardLink>
        </div>
      </FadeIn>

      <FadeIn immediate delay={0.12} className="relative mx-auto mt-20">
        <HeroConsole />
      </FadeIn>
    </section>
  );
}
