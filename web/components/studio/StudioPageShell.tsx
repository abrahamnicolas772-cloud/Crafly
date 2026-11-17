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
    <main className="relative min-h-screen overflow-x-hidden overflow-y-auto bg-[#0A0A0B] text-white">
      <MaintenanceBanner />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 50% 40% at 20% 10%, rgba(225,29,72,0.16), transparent 55%), radial-gradient(ellipse 40% 35% at 85% 80%, rgba(225,29,72,0.1), transparent 50%)",
        }}
      />
      <div className="relative mx-auto max-w-[1440px] px-4 py-6 md:px-8">{children}</div>
    </main>
  );
}
