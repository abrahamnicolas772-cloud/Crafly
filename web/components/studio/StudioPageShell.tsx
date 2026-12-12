"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { MaintenanceBanner } from "@/components/merchant/MaintenanceBanner";
import type { ReactNode } from "react";

export function StudioFallback() {
  const t = useAppCopy();
  return <p className="text-sm text-[#294532]/60">{t.studio.loading}</p>;
}

export function StudioPageShell({ children }: { children: ReactNode }) {
  return (
    <main className="relative h-dvh overflow-hidden bg-[#f5f8f5] text-[#14251a]">
      <MaintenanceBanner />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 48% 42% at 4% 0%, rgba(34,197,94,0.13), transparent 62%), radial-gradient(ellipse 36% 40% at 96% 100%, rgba(34,197,94,0.09), transparent 58%), linear-gradient(145deg, #080d0a 0%, #070a08 52%, #090e0b 100%)",
        }}
      />
      <div className="relative mx-auto flex h-full w-full max-w-[1920px] flex-col px-3 py-2 sm:px-4 sm:py-2.5 2xl:px-6">{children}</div>
    </main>
  );
}
