"use client";

import { LanguageToggle } from "@/components/landing/LanguageToggle";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { cn } from "@/lib/cn";
import type { SessionUser } from "@/lib/mock-auth";
import { Bell, Menu, Search } from "lucide-react";
import { useState, type ReactNode } from "react";

export type DashTone = "merchant" | "admin" | "client";

const TONE: Record<
  DashTone,
  { accent: string; glow: string; badgeClass: string }
> = {
  merchant: {
    accent: "#20a464",
    glow: "rgba(34,197,94,0.12)",
    badgeClass: "border-[#22c55e]/25 bg-[#22c55e]/10 text-[#86efac]",
  },
  admin: {
    accent: "#20a464",
    glow: "rgba(34,197,94,0.12)",
    badgeClass: "border-[#22c55e]/25 bg-[#22c55e]/10 text-[#86efac]",
  },
  client: {
    accent: "#FB7185",
    glow: "rgba(251,113,133,0.14)",
    badgeClass: "border-rose-300/30 bg-rose-400/10 text-rose-100",
  },
};

export function DashFrame({
  user,
  tone,
  sidebar,
  title,
  children,
  lightContent = false,
}: {
  user: SessionUser;
  tone: DashTone;
  sidebar: (args: { open: boolean; onClose: () => void }) => ReactNode;
  title: string;
  children: ReactNode;
  lightContent?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const t = TONE[tone];
  const copy = useAppCopy();
  const badge = tone === "admin" ? copy.dash.admin : tone === "merchant" ? copy.dash.merchant : copy.dash.client;

  return (
    <div className={cn("relative flex min-h-screen", lightContent ? "bg-[#f2f5f1] text-[#18251d]" : "bg-[#08080a] text-white")}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-72"
        style={{ background: `radial-gradient(ellipse 70% 50% at 20% 0%, ${t.glow}, transparent 62%)` }}
      />
      {sidebar({ open, onClose: () => setOpen(false) })}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className={cn("sticky top-0 z-20 flex h-14 items-center gap-3 border-b px-4 backdrop-blur-xl md:px-6", lightContent ? "border-[#dfe7e0] bg-white/90" : "border-white/[0.06] bg-[#08080a]/80")}>
          <button
            type="button"
            className={cn("rounded-lg border p-2 md:hidden", lightContent ? "border-[#d7e0d8] text-[#26352b]" : "border-white/10")}
            onClick={() => setOpen(true)}
            aria-label={copy.dash.openMenu}
          >
            <Menu className="h-4 w-4" />
          </button>
          <p className="font-poppins hidden text-sm font-semibold tracking-tight md:block">{title}</p>
          <label className="relative ml-auto hidden min-w-0 max-w-xs flex-1 md:block">
            <Search className={cn("pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2", lightContent ? "text-[#88958a]" : "text-white/35")} />
            <input
              type="search"
              placeholder={copy.dash.search}
              className={cn("h-9 w-full rounded-lg border pl-9 pr-3 text-[13px] outline-none", lightContent ? "border-[#dfe7e0] bg-[#f7f9f7] placeholder:text-[#98a39a] focus:border-[#16834c]" : "border-white/[0.08] bg-white/[0.04] placeholder:text-white/30 focus:border-white/20")}
            />
          </label>
          <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide", t.badgeClass)}>
            {badge}
          </span>
          <div className={lightContent ? "[&_label]:text-[#56665a]" : ""}><LanguageToggle /></div>
          <button type="button" className={cn("relative rounded-lg border p-2", lightContent ? "border-[#dfe7e0] text-[#56665a]" : "border-white/10 text-white/60")} aria-label={copy.dash.notifications}>
            <Bell className="h-4 w-4" />
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full" style={{ background: t.accent }} />
          </button>
          <div className="flex items-center gap-2">
            <ProfileAvatar email={user.email} name={user.name} role={user.role} size={32} />
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-[13px] font-medium leading-none">{user.name}</p>
              <p className={cn("mt-1 truncate text-[11px]", lightContent ? "text-[#78847a]" : "text-white/40")}>{user.email}</p>
            </div>
          </div>
        </header>
        <main className={cn("flex-1 p-4 md:p-7", lightContent ? "bg-[#f2f5f1]" : "")}>{children}</main>
      </div>
    </div>
  );
}

export function DashPageHeading({
  kicker,
  title,
  action,
  tone,
}: {
  kicker: string;
  title: string;
  action?: ReactNode;
  tone: DashTone;
}) {
  const color = TONE[tone].accent;
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color }}>
          {kicker}
        </p>
        <h1 className="font-poppins mt-1.5 text-[1.75rem] font-semibold tracking-tight md:text-[2rem]">{title}</h1>
      </div>
      {action}
    </div>
  );
}

export function DashStat({
  label,
  value,
  hint,
  icon,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: ReactNode;
  tone: DashTone;
}) {
  return (
    <article className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-medium uppercase tracking-wide text-white/45">{label}</p>
        <span
          className="grid h-8 w-8 place-items-center rounded-lg"
          style={{ background: `${TONE[tone].accent}22`, color: TONE[tone].accent }}
        >
          {icon}
        </span>
      </div>
      <p className="font-poppins mt-4 text-[1.75rem] font-semibold tracking-tight">
        {value}
        {hint ? <span className="ml-2 text-sm font-medium text-emerald-300">{hint}</span> : null}
      </p>
    </article>
  );
}
