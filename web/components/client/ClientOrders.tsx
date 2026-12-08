"use client";

import { DashPageHeading } from "@/components/dash/DashFrame";
import { useAppCopy } from "@/components/landing/LandingLocale";

export function ClientOrders() {
  const t = useAppCopy();
  return (
    <div>
      <DashPageHeading tone="client" kicker={t.clientOrders.kicker} title={t.clientOrders.title} />
      <div className="rounded-2xl border border-dashed border-white/[0.10] bg-white/[0.025] px-6 py-16 text-center text-sm text-white/45">{t.clientOrders.empty}</div>
    </div>
  );
}
