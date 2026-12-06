"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { MaintenanceBanner } from "@/components/merchant/MaintenanceBanner";
import type { ReactNode } from "react";

export function StudioFallback() {
  const t = useAppCopy();
  return <p className="text-sm text-white/50">{t.studio.loading}</p>;
}

export function StudioPageShell({ children }: { children: ReactNode }) {
  return (
    <main className="relative h-dvh overflow-hidden bg-[#080a09] text-white">
      <MaintenanceBanner />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 50% 40% at 20% 10%, rgba(34,197,94,0.16), transparent 55%), radial-gradient(ellipse 40% 35% at 85% 80%, rgba(34,197,94,0.1), transparent 50%)",
        }}
      />
      <div className="relative mx-auto flex h-full w-full max-w-[1680px] flex-col px-3 py-2.5 sm:px-5 sm:py-3 xl:px-7">{children}</div>
    </main>
  );
}
