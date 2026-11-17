"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { MerchantLogout } from "@/components/merchant/MerchantLogout";
import { MERCHANT_PROFILE } from "@/lib/mock-merchant";
import type { SessionUser } from "@/lib/mock-auth";
import { cn } from "@/lib/cn";
import { Cable, Home, LayoutDashboard, Layers, Palette, Settings, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINK_META = [
  { href: "/merchant/dashboard", key: "dashboard" as const, icon: LayoutDashboard },
  { href: "/studio", key: "studio" as const, icon: Palette },
  { href: "/merchant/options", key: "options" as const, icon: Layers },
  { href: "/merchant/orders", key: "orders" as const, icon: ShoppingBag },
  { href: "/merchant/integrations", key: "integrations" as const, icon: Cable },
  { href: "/merchant/settings", key: "settings" as const, icon: Settings },
];

export function MerchantSidebar({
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
  const links = LINK_META.map((link) => ({ ...link, label: t.merchantNav[link.key] }));

  return (
    <>
      {open ? (
        <button type="button" className="fixed inset-0 z-30 bg-black/60 md:hidden" aria-label={t.dash.closeMenu} onClick={onClose} />
      ) : null}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-white/[0.06] bg-[#0c0c0f] px-3 py-4 transition-transform md:static md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="mb-6 flex items-center justify-between px-2">
          <Link href="/merchant/dashboard" className="flex min-w-0 items-center gap-2" onClick={onClose}>
            <BrandLogo heightClass="h-7" />
          </Link>
          <button type="button" className="rounded-md p-1 text-white/70 md:hidden" onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/30">{t.dash.console}</p>
        <nav className="flex flex-1 flex-col gap-0.5">
          {links.map((link) => {
            const active = pathname === link.href || (link.href !== "/studio" && pathname.startsWith(`${link.href}/`));
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2 py-2 text-[13px] font-medium",
                  active ? "bg-[#E11D48]/12 text-white" : "text-white/55 hover:bg-white/[0.04] hover:text-white",
                )}
              >
                <span
                  className={cn(
                    "grid h-8 w-8 place-items-center rounded-lg",
                    active ? "bg-[#E11D48]/20 text-[#E11D48]" : "bg-white/[0.04] text-white/45",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-2 px-0.5">
          <a
            href="/"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.08] px-3 py-2 text-xs text-white/55 hover:bg-white/[0.05] hover:text-white"
          >
            <Home className="h-3.5 w-3.5" />
            {t.dash.home}
          </a>
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
            <p className="text-[13px] font-medium">
              {user.name} · {MERCHANT_PROFILE.plan}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-white/40">{user.email}</p>
            <MerchantLogout />
          </div>
        </div>
      </aside>
    </>
  );
}
