"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { MaintenanceBanner } from "@/components/merchant/MaintenanceBanner";
import type { ReactNode } from "react";

export function StudioFallback() {
  const t = useAppCopy();
  return <p className="text-sm text-[#59645d]/60">{t.studio.loading}</p>;
}

export function StudioPageShell({ children }: { children: ReactNode }) {
  return (
    <main className="studio-light relative h-dvh overflow-hidden bg-[#eef3ef] text-[#18211b]">
      <MaintenanceBanner />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 78% 54% at 50% 0%, rgba(35,170,86,0.22), transparent 68%), radial-gradient(ellipse 45% 55% at 8% 58%, rgba(58,153,88,0.16), transparent 72%), radial-gradient(ellipse 45% 45% at 95% 90%, rgba(40,155,83,0.16), transparent 75%), linear-gradient(145deg, #f0f9f1 0%, #e0f0e3 70%, #cfe6d5 100%)",
        }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-35" style={{ backgroundImage: "linear-gradient(rgba(36,88,54,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(36,88,54,.08) 1px, transparent 1px)", backgroundSize: "72px 72px", maskImage: "linear-gradient(to bottom, black, transparent 95%)" }} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[72%] opacity-65" style={{ backgroundImage: "linear-gradient(rgba(74,222,128,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(74,222,128,.1) 1px, transparent 1px)", backgroundSize: "42px 42px", maskImage: "radial-gradient(ellipse 70% 72% at 50% 55%, black 12%, transparent 100%)" }} />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[290px] h-[480px] w-[min(1000px,95vw)] -translate-x-1/2 rounded-full bg-[#16a34a]/10 blur-[155px]" />
      <div className="relative mx-auto flex h-full w-full max-w-[1920px] flex-col px-3 py-2 sm:px-4 sm:py-2.5 2xl:px-6">{children}</div>
    </main>
  );
}
