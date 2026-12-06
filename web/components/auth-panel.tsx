"use client";

import { BackgroundGlow } from "@/components/landing/BackgroundGlow";
import { LanguageToggle } from "@/components/landing/LanguageToggle";
import Link from "next/link";
import { House } from "lucide-react";

export function AuthPanel({
  kicker,
  title,
  asideLead,
  heading,
  lead,
  children,
  variant = "default",
}: {
  kicker: string;
  title: string;
  asideLead?: string;
  heading: string;
  lead: string;
  children: React.ReactNode;
  variant?: "default" | "login";
}) {
  const isLogin = variant === "login";
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080a09] px-4 py-6 text-white sm:py-8">
      <BackgroundGlow />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.04)_1px,transparent_1px)] bg-[size:56px_56px] opacity-60 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_30%,black,transparent_78%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 hero-noise" />

      <div className="relative w-full max-w-[1080px]">
        <div className="mb-4 flex items-center justify-between gap-4 sm:mb-5">
          <Link
            href="/"
            aria-label="Accueil"
            title="Accueil"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/65 transition hover:border-[#22c55e]/40 hover:bg-[#22c55e]/10 hover:text-[#4ade80]"
          >
            <House size={17} strokeWidth={1.8} aria-hidden="true" />
          </Link>
          <div className={isLogin ? "[&_label]:text-white/70" : ""}><LanguageToggle /></div>
        </div>

        <div className="grid overflow-hidden rounded-[24px] border border-white/10 bg-[#101411] shadow-[0_40px_140px_-20px_rgba(34,197,94,0.18)] backdrop-blur-2xl lg:grid-cols-[1.08fr_0.92fr]">
          <aside className="relative hidden min-h-[430px] overflow-hidden border-r border-white/[0.08] bg-gradient-to-br from-[#123d29] via-[#0b2418] to-[#0a100c] lg:flex">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div
              aria-hidden
              className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(74,222,128,.14),transparent_48%),linear-gradient(145deg,rgba(0,0,0,.02),rgba(0,0,0,.42))]"
            />
            <div className="relative z-10 flex w-full flex-col justify-between p-8 sm:p-9">
              <div>
                <p className={`text-[11px] uppercase tracking-[0.22em] ${isLogin ? "text-white/70" : "text-[#4ade80]"}`}>{kicker}</p>
                <h1 className="font-poppins mt-4 max-w-[12ch] text-[2rem] font-semibold leading-[1.15] tracking-tight text-white">
                  {title}
                </h1>
                {asideLead ? (
                  <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/75">{asideLead}</p>
                ) : null}
              </div>
              <div className="space-y-4 text-sm text-white/85"><p>▣ &nbsp; Gérer votre boutique<br/><span className="pl-6 text-xs text-white/65">Commandes, produits et personnalisation au même endroit.</span></p><p>↗ &nbsp; Garder le rythme<br/><span className="pl-6 text-xs text-white/65">Chaque commande arrive prête pour votre atelier.</span></p><p>✦ &nbsp; Développer votre activité<br/><span className="pl-6 text-xs text-white/65">Shopify, TikTok Shop et Walmart connectés.</span></p></div>
            </div>
          </aside>

          <section className="flex flex-col justify-center bg-[#101411] px-6 py-8 sm:px-10 sm:py-9">
            <div className="mb-5">
              <h2 className="font-poppins text-2xl font-semibold tracking-tight text-white">{heading}</h2>
              <p className="mt-1.5 text-sm text-white/45">{lead}</p>
            </div>
            {children}
          </section>
        </div>
      </div>
    </main>
  );
}
