"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { BackgroundGlow } from "@/components/landing/BackgroundGlow";
import { LanguageToggle } from "@/components/landing/LanguageToggle";
import Link from "next/link";

export function AuthPanel({
  kicker,
  title,
  asideLead,
  heading,
  lead,
  children,
}: {
  kicker: string;
  title: string;
  asideLead?: string;
  heading: string;
  lead: string;
  children: React.ReactNode;
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0a0002] px-4 py-10 text-white">
      <BackgroundGlow />
      <div aria-hidden className="pointer-events-none absolute inset-0 hero-quadrille opacity-60" />
      <div aria-hidden className="pointer-events-none absolute inset-0 hero-noise" />

      <div className="relative w-full max-w-[920px]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2 text-[13px] text-white/50 transition hover:text-white">
            <BrandLogo />
          </Link>
          <LanguageToggle />
        </div>

        <div className="grid overflow-hidden rounded-[28px] border border-white/10 bg-black/40 shadow-[0_40px_140px_-20px_rgba(225,29,72,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl lg:grid-cols-[0.92fr_1.08fr]">
          <aside className="relative hidden min-h-[560px] overflow-hidden border-white/10 lg:flex lg:border-r">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/login-panel.jpg"
              alt=""
              className="absolute inset-0 h-full w-full object-cover object-[center_70%]"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/40"
            />
            <div className="relative z-10 flex w-full flex-col justify-between p-10">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#E11D48]">{kicker}</p>
                <h1 className="font-poppins mt-4 max-w-[12ch] text-[2rem] font-semibold leading-[1.15] tracking-tight">
                  {title}
                </h1>
                {asideLead ? (
                  <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">{asideLead}</p>
                ) : null}
              </div>
              <p className="text-xs text-white/45">Crafly</p>
            </div>
          </aside>

          <section className="flex flex-col justify-center px-6 py-10 sm:px-12">
            <div className="mb-8">
              <h2 className="font-poppins text-2xl font-semibold tracking-tight">{heading}</h2>
              <p className="mt-1.5 text-sm text-white/45">{lead}</p>
            </div>
            {children}
          </section>
        </div>
      </div>
    </main>
  );
}
