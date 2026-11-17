"use client";

import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { DashFrame } from "@/components/dash/DashFrame";
import type { SessionUser } from "@/lib/mock-auth";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function AdminShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const pathname = usePathname();
  const t = useAppCopy();
  const titles: Record<string, string> = {
    "/admin/dashboard": t.adminNav.overview,
    "/admin/merchants": t.adminNav.merchants,
    "/admin/subscriptions": t.adminNav.subscriptions,
    "/admin/settings": t.adminNav.settings,
  };
  const title = pathname.startsWith("/admin/merchants/") ? t.adminNav.merchantFile : titles[pathname] ?? t.dash.admin;

  return (
    <DashFrame
      user={user}
      tone="admin"
      title={title}
      sidebar={({ open, onClose }) => <AdminSidebar user={user} open={open} onClose={onClose} />}
    >
      {children}
    </DashFrame>
  );
}
