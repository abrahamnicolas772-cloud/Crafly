"use client";

import { ClientSidebar } from "@/components/client/ClientSidebar";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { DashFrame } from "@/components/dash/DashFrame";
import type { SessionUser } from "@/lib/mock-auth";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function ClientShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const pathname = usePathname();
  const t = useAppCopy();
  const titles: Record<string, string> = {
    "/client/dashboard": t.clientNav.space,
    "/client/orders": t.clientNav.orders,
    "/client/settings": t.clientNav.account,
  };
  const title = titles[pathname] ?? t.dash.client;

  return (
    <DashFrame
      user={user}
      tone="client"
      title={title}
      sidebar={({ open, onClose }) => <ClientSidebar user={user} open={open} onClose={onClose} />}
    >
      {children}
    </DashFrame>
  );
}
