"use client";

import { HardLink } from "@/components/landing/HardLink";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useLandingCopy } from "@/components/landing/LandingLocale";
import { ArrowDown, ArrowUpRight, Image as ImageIcon, LayoutDashboard, PackageCheck, Search, Type } from "lucide-react";

function ConsolePreview() {
  const navIcons = [LayoutDashboard, PackageCheck, ImageIcon, Type];
  return (
    <div role="img" aria-label="Aperçu minimaliste de la console CustomifyPro" className="relative mx-auto w-full max-w-[1030px] overflow-hidden rounded-t-[18px] border border-[#b87333]/35 bg-[#101113] text-left shadow-[0_40px_120px_rgba(0,0,0,0.55),0_0_70px_rgba(184,115,51,0.09)] sm:rounded-t-[22px]">
      <div className="grid h-11 grid-cols-[56px_1fr] border-b border-white/[0.06] bg-[#111214] sm:h-[54px] sm:grid-cols-[120px_1fr]">
        <div className="flex items-center justify-center border-r border-white/[0.06] sm:justify-start sm:px-4"><BrandLogo heightClass="h-3.5 sm:h-5" /></div>
        <div className="flex items-center gap-3 px-3 sm:px-5">
          <div className="flex h-6 min-w-0 flex-1 items-center gap-2 rounded-full bg-[#202123] px-3 sm:h-7 sm:max-w-[360px]"><Search size={11} className="shrink-0 text-white/25" /><span className="h-1.5 w-24 rounded-full bg-white/[0.08] sm:w-40" /></div>
          <div className="ml-auto flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#b87333] shadow-[0_0_9px_rgba(184,115,51,.65)]" /><span className="h-4 w-4 rounded-full bg-white/[0.07] sm:h-[18px] sm:w-[18px]" /><span className="h-5 w-10 rounded-full bg-[#202123] sm:h-6 sm:w-[58px]" /></div>
        </div>
      </div>
      <div className="grid min-h-[210px] grid-cols-[56px_1fr] sm:min-h-[270px] sm:grid-cols-[120px_1fr]">
        <aside aria-hidden className="border-r border-white/[0.06] bg-[#111214] px-1.5 py-4 sm:px-3">
          <div className="mb-4 hidden h-4 w-[62px] rounded-full bg-white/[0.055] sm:block" />
          <div className="space-y-2.5">{navIcons.map((Icon, i) => <div key={i} className={`flex h-7 items-center justify-center gap-2 rounded-md sm:justify-start sm:px-2 ${i === 0 ? "bg-[#22c55e]/10 text-[#4ade80]" : "text-white/30"}`}><Icon size={12} /><span className={`hidden h-1.5 rounded-full sm:block ${i === 0 ? "w-[54px] bg-[#4ade80]/35" : "w-[44px] bg-white/[0.09]"}`} /></div>)}</div>
        </aside>
        <div aria-hidden className="relative min-w-0 overflow-hidden p-2.5 sm:p-4" style={{ backgroundColor: "#0b0c0d", backgroundImage: "linear-gradient(rgba(255,255,255,.028) 1px, transparent 1px),linear-gradient(90deg,rgba(255,255,255,.028) 1px,transparent 1px)", backgroundSize: "36px 36px" }}>
          <div className="relative grid grid-cols-3 gap-2 sm:gap-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="min-h-[62px] rounded-lg border border-white/[0.045] bg-[#171819]/95 p-2.5 shadow-[0_8px_22px_rgba(0,0,0,0.12)] sm:min-h-[82px] sm:rounded-xl sm:p-3.5"><span className={`mb-2 block h-1.5 rounded-full bg-white/[0.14] ${index % 2 === 0 ? "w-1/2" : "w-2/5"}`} /><span className="mb-1.5 block h-1.5 w-4/5 rounded-full bg-white/[0.08]" /><span className="block h-1.5 w-3/5 rounded-full bg-white/[0.06]" /></div>)}</div>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  const t = useLandingCopy();
  return (
    <section className="hero-emerald relative isolate overflow-hidden px-5 pt-3 sm:pt-4">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{
        backgroundImage: "linear-gradient(rgba(203,255,218,.13) 1px, transparent 1px), linear-gradient(90deg, rgba(203,255,218,.13) 1px, transparent 1px), radial-gradient(ellipse at 8% 75%, #9acb9f 0%, transparent 43%), radial-gradient(ellipse at 78% 28%, #419872 0%, transparent 52%), linear-gradient(100deg,#52976e,#24674e 47%,#55a078)",
        backgroundSize: "64px 64px, 64px 64px, auto, auto, auto"
      }} />
      <div className="mx-auto max-w-[1000px] text-center">
        <p className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-[#103d29]/25 bg-[#d6efd8]/25 px-3 py-1.5 text-[10px] font-medium text-[#103d29] sm:text-[11px]">
          {t.hero.announcement}
        </p>
        <h1 className="mx-auto max-w-[1150px] text-[3rem] font-semibold leading-[1.02] tracking-[-0.055em] text-[#06291d] sm:text-[4.5rem] lg:text-[5.5rem]">
          <span className="block [text-shadow:0_2px_12px_rgba(255,255,255,0.55)]">{t.hero.line1}</span>
          <span className="block [text-shadow:0_2px_12px_rgba(255,255,255,0.55)]">{t.hero.line2}</span>
          <span className="hero-white-shadow block font-normal">{t.hero.line3}.</span>
        </h1>
        <p className="hero-white-shadow mx-auto mt-5 max-w-[900px] text-[15px] leading-relaxed sm:text-[18px]">{t.hero.sub1} {t.hero.sub2}</p>
        <div className="hero-actions mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <HardLink href="/studio" className="landing-cta inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-5 text-[12px] font-semibold"><span>{t.hero.studio}</span><ArrowUpRight size={14} /></HardLink>
          <HardLink href="/signup" className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-white/[0.1] bg-white/[0.035] px-5 text-[12px] font-medium text-white/80 transition hover:bg-white/[0.07] hover:text-white"><span>{t.hero.trial}</span><ArrowDown size={13} /></HardLink>
          <HardLink href="/pricing" className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-[#4ade80]/20 bg-[#22c55e]/[0.06] px-5 text-[12px] font-medium text-[#a7f3c1] transition hover:border-[#4ade80]/35 hover:bg-[#22c55e]/[0.12]"><span>{t.hero.prices}</span><ArrowUpRight size={13} /></HardLink>
        </div>
      </div>
      <div className="mx-auto mt-8 max-w-[1090px] px-0 sm:mt-9 sm:px-4"><ConsolePreview /></div>
    </section>
  );
}
