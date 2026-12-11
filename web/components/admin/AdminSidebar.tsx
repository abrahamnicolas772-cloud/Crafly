"use client";

import { AdminLogout } from "@/components/admin/AdminLogout";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { SessionUser } from "@/lib/mock-auth";
import { cn } from "@/lib/cn";
import { CreditCard, Home, LayoutDashboard, Settings, Store, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINK_META = [
  { href: "/admin/dashboard", key: "overview" as const, icon: LayoutDashboard },
  { href: "/admin/merchants", key: "merchants" as const, icon: Store },
  { href: "/admin/subscriptions", key: "subscriptions" as const, icon: CreditCard },
  { href: "/admin/settings", key: "settings" as const, icon: Settings },
];

export function AdminSidebar({
  user,
  open,
  onClose,
}: {
  user: SessionUser;
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const t = useAppCopy();
  const links = LINK_META.map((link) => ({ ...link, label: t.adminNav[link.key] }));

  return (
    <>
      {open ? (
        <button type="button" className="fixed inset-0 z-30 bg-black/60 md:hidden" aria-label={t.dash.closeMenu} onClick={onClose} />
      ) : null}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-[#22c55e]/15 bg-[#07130c] px-3 py-4 transition-transform md:static md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="mb-6 flex items-center justify-between gap-2 px-2">
          <Link href="/admin/dashboard" className="flex min-w-0 items-center gap-2" onClick={onClose}>
            <BrandLogo heightClass="h-7" />
            <span className="rounded-full border border-[#22c55e]/25 bg-[#22c55e]/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-[#86efac]">
              ADMIN
            </span>
          </Link>
          <button type="button" className="rounded-md p-1 text-white/70 md:hidden" onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">{t.dash.platform}</p>
        <nav className="flex flex-1 flex-col gap-0.5">
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2 py-2 text-[13px] font-medium",
                  active ? "bg-[#22c55e]/10 text-white ring-1 ring-inset ring-[#22c55e]/20" : "text-white/55 hover:bg-white/[0.04] hover:text-white",
                )}
              >
                <span
                  className={cn(
                    "grid h-8 w-8 place-items-center rounded-lg",
                    active ? "bg-[#22c55e]/15 text-[#86efac]" : "bg-white/[0.04] text-white/45",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-2">
          <a
            href="/"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-white/65 hover:border-[#22c55e]/25 hover:bg-[#22c55e]/10 hover:text-white"
          >
            <Home className="h-3.5 w-3.5" />
            {t.dash.home}
          </a>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-3">
            <p className="text-[13px] font-medium">{user.name} · Admin</p>
            <p className="mt-0.5 truncate text-[11px] text-white/45">{user.email}</p>
            <AdminLogout />
          </div>
        </div>
      </aside>
    </>
  );
}
