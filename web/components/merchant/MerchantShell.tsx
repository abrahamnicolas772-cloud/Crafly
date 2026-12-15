"use client";

import { DashFrame } from "@/components/dash/DashFrame";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { MaintenanceBanner } from "@/components/merchant/MaintenanceBanner";
import { MerchantSidebar } from "@/components/merchant/MerchantSidebar";
import type { SessionUser } from "@/lib/mock-auth";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function MerchantShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const pathname = usePathname();
  const t = useAppCopy();
  const titles: Record<string, string> = {
    "/merchant/dashboard": t.merchantNav.dashboard,
    "/merchant/options": t.merchantNav.options,
    "/merchant/orders": t.merchantNav.orders,
    "/merchant/workshop": t.merchantNav.workshop,
    "/merchant/integrations": t.merchantNav.integrations,
    "/merchant/settings": t.merchantNav.settings,
  };
  const title = titles[pathname] ?? t.merchantNav.fallback;

  return (
    <DashFrame
      user={user}
      tone="merchant"
      title={title}
      sidebar={({ open, onClose }) => <MerchantSidebar user={user} open={open} onClose={onClose} />}
    >
      <MaintenanceBanner />
      {children}
    </DashFrame>
  );
}
