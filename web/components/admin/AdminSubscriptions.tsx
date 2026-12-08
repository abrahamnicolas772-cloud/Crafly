"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";

export function AdminSubscriptions() {
  const t = useAppCopy();
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B45309]">{t.adminSubs.kicker}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{t.adminSubs.title}</h1>
      </div>
      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.035] p-8 text-center">
        <p className="text-base font-medium">{t.adminSubs.notActive}</p>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-white/50">{t.adminSubs.notActiveLead}</p>
      </section>
    </div>
  );
}
