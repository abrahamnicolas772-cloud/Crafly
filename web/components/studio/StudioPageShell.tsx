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
    <main className="relative h-dvh overflow-hidden bg-white text-[#18211b]">
      <MaintenanceBanner />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 46% 38% at 6% 0%, rgba(34,197,94,0.035), transparent 65%), radial-gradient(ellipse 34% 38% at 98% 100%, rgba(34,197,94,0.025), transparent 62%), linear-gradient(145deg, #ffffff 0%, #fdfefd 55%, #ffffff 100%)",
        }}
      />
      <div className="relative mx-auto flex h-full w-full max-w-[1920px] flex-col px-3 py-2 sm:px-4 sm:py-2.5 2xl:px-6">{children}</div>
    </main>
  );
}
