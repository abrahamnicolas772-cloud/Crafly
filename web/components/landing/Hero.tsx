"use client";

import { HardLink } from "@/components/landing/HardLink";
import { DashFrame } from "@/components/dash/DashFrame";
import { MerchantSidebar } from "@/components/merchant/MerchantSidebar";
import { useAppCopy, useLandingCopy, useLandingLocale } from "@/components/landing/LandingLocale";
import { MerchantDashboardView } from "@/components/merchant/MerchantDashboardView";
import type { SessionUser } from "@/lib/mock-auth";
import { ArrowDown, ArrowUpRight } from "lucide-react";

function DashboardPreview({ user }: { user: SessionUser | null }) {
  const { locale } = useLandingLocale();
  const liveUser = user?.role === "merchant" ? user : null;
  const liveConsole = Boolean(liveUser);
  const demoName = locale === "fr" ? "Boutique Démo" : "Demo Store";
  const consoleUser: SessionUser = liveUser ?? { name: demoName, email: "demo@customifypro.test", role: "merchant" };
  const merchantName = consoleUser.name;
  const appCopy = useAppCopy();
  return (
    <div className="relative mx-auto max-w-[1280px] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0b0e0c] p-2 shadow-[0_40px_120px_rgba(0,0,0,0.5),0_0_90px_rgba(34,197,94,0.08)] sm:rounded-[22px] sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#111512] px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2.5"><span className="h-2 w-2 rounded-full bg-[#4ade80]" /><span className="text-[11px] font-semibold text-white/80">CustomifyPro · Console</span></div>
        <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[9px] font-medium text-white/45">{liveConsole ? (locale === "fr" ? "Connectée à votre boutique" : "Connected to your store") : (locale === "fr" ? "Démo · données de démonstration" : "Demo · sample data")}</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-white/[0.06] bg-[#08080a]">
        <DashFrame user={consoleUser} tone="merchant" title={appCopy.merchantNav.dashboard} sidebar={({ open, onClose }) => <MerchantSidebar user={consoleUser} open={open} onClose={onClose} preview={!liveConsole} />}>
          <MerchantDashboardView merchantName={merchantName} preview={!liveConsole} />
        </DashFrame>
      </div>
    </div>
  );
}

export function Hero({ user = null }: { user?: SessionUser | null } = {}) {
  const t = useLandingCopy();
  return (
    <section className="relative isolate overflow-hidden bg-[#070908] px-5 pt-3 sm:pt-4">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-35" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px)", backgroundSize: "72px 72px", maskImage: "linear-gradient(to bottom, black, transparent 95%)" }} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[68%] opacity-45" style={{ backgroundImage: "linear-gradient(rgba(74,222,128,.075) 1px, transparent 1px), linear-gradient(90deg, rgba(74,222,128,.075) 1px, transparent 1px)", backgroundSize: "42px 42px", maskImage: "radial-gradient(ellipse 70% 72% at 50% 55%, black 12%, transparent 100%)" }} />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[290px] -z-10 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-[#16a34a]/15 blur-[150px]" />
      <div className="mx-auto max-w-[1000px] text-center">
        <p className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.035] px-3 py-1.5 text-[10px] font-medium text-white/65 shadow-[0_6px_24px_rgba(0,0,0,0.18)] sm:text-[11px]">
          {t.hero.announcement}
        </p>
        <h1 className="mx-auto max-w-[1000px] text-[2.55rem] font-semibold leading-[1.02] tracking-[-0.055em] text-white sm:text-6xl lg:text-[4.35rem]">
          <span className="block">{t.hero.line1}</span>
          <span className="block">{t.hero.line2}</span>
          <span className="block text-[#4ade80]">{t.hero.line3}.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-none text-[12px] leading-relaxed text-white/48 sm:text-[14px] lg:whitespace-nowrap">{t.hero.sub1} {t.hero.sub2}</p>
        <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
          <HardLink href="/signup" className="landing-cta inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-5 text-[12px] font-semibold"><span>{t.hero.trial}</span><ArrowUpRight size={14} /></HardLink>
          <HardLink href="/studio" className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-white/[0.1] bg-white/[0.035] px-5 text-[12px] font-medium text-white/80 transition hover:bg-white/[0.07] hover:text-white"><span>{t.hero.studio}</span><ArrowDown size={13} /></HardLink>
        </div>
      </div>
      <div className="mx-auto mt-8 max-w-[1320px] px-0 sm:mt-9 sm:px-4"><DashboardPreview user={user} /></div>
    </section>
  );
}
