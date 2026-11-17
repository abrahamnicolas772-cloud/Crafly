"use client";

import { DashPageHeading, DashStat } from "@/components/dash/DashFrame";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { CLIENT_CREATIONS, CLIENT_ORDERS, CLIENT_PROFILE } from "@/lib/mock-client";
import { Palette, ShoppingBag, Sparkles } from "lucide-react";
import Link from "next/link";

export function ClientDashboardView({ studioPaid }: { studioPaid: boolean }) {
  const t = useAppCopy();
  const ready = CLIENT_CREATIONS.filter((item) => item.status === "ready").length;

  return (
    <div>
      <DashPageHeading
        tone="client"
        kicker={t.clientDash.kicker}
        title={`${t.clientDash.hello}, ${CLIENT_PROFILE.name}`}
        action={
          <Link
            href={studioPaid ? "/studio" : "/pricing"}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[#E11D48] px-4 text-[13px] font-semibold text-white"
          >
            {studioPaid ? t.clientDash.openStudio : t.clientDash.unlockStudio}
          </Link>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <DashStat tone="client" label={t.clientDash.creations} value={String(CLIENT_CREATIONS.length)} icon={<Sparkles className="h-4 w-4" />} />
        <DashStat tone="client" label={t.clientDash.filesReady} value={String(ready)} icon={<Palette className="h-4 w-4" />} />
        <DashStat tone="client" label={t.clientDash.orders} value={String(CLIENT_ORDERS.length)} icon={<ShoppingBag className="h-4 w-4" />} />
      </div>

      <section className="mt-6 overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#E11D48]/18 to-white/[0.03] p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-200/80">Studio</p>
        <h2 className="font-poppins mt-2 text-xl font-semibold">{t.clientDash.personalizeTitle}</h2>
        <p className="mt-2 max-w-lg text-sm text-white/55">{t.clientDash.personalizeBody}</p>
        <Link
          href={studioPaid ? "/studio" : "/pricing"}
          className="mt-5 inline-flex h-10 items-center rounded-lg border border-white/15 bg-white/10 px-4 text-[13px] font-medium hover:bg-white/15"
        >
          {t.clientDash.continue}
        </Link>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-poppins text-base font-semibold">{t.clientDash.recent}</h2>
            <Link href="/studio" className="text-[12px] text-white/45 hover:text-white">
              Studio
            </Link>
          </div>
          <ul className="space-y-3">
            {CLIENT_CREATIONS.map((item) => (
              <li key={item.id} className="flex items-center gap-3 rounded-xl border border-white/[0.06] p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.thumb} alt="" className="h-12 w-12 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">{t.clientItems[item.id].title}</p>
                  <p className="text-[11px] text-white/40">
                    {t.clientItems[item.id].product} · {item.dateLabel}
                  </p>
                </div>
                <span className="shrink-0 rounded-md border border-white/10 px-2 py-0.5 text-[11px] text-white/60">
                  {t.clientStatus[item.status]}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-poppins text-base font-semibold">{t.clientDash.myOrders}</h2>
            <Link href="/client/orders" className="text-[12px] text-white/45 hover:text-white">
              {t.clientDash.seeAll}
            </Link>
          </div>
          <ul className="divide-y divide-white/[0.06]">
            {CLIENT_ORDERS.map((order) => (
              <li key={order.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-[13px] font-medium">{t.clientItems[order.id].title}</p>
                  <p className="text-[12px] text-white/40">
                    {order.id} · {order.dateLabel}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[13px] font-medium">{order.total}</p>
                  <p className="text-[11px] text-white/40">{t.clientStatus[order.status]}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
