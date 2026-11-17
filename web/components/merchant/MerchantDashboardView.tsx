"use client";

import { DashPageHeading, DashStat } from "@/components/dash/DashFrame";
import { useAppCopy } from "@/components/landing/LandingLocale";
import {
  CHANNELS,
  MERCHANT_PROFILE,
  OPTION_SETS,
  activeOptionSetCount,
  recentOrders,
} from "@/lib/mock-merchant";
import { Download, Layers, ShoppingBag } from "lucide-react";
import Link from "next/link";

const CHANNEL_LABEL: Record<(typeof CHANNELS)[number]["id"], string> = {
  shopify: "Shopify",
  tiktok: "TikTok",
  walmart: "Walmart",
};

export function MerchantDashboardView() {
  const t = useAppCopy();
  const activeSets = activeOptionSetCount(OPTION_SETS);
  const latest = recentOrders();
  const used = MERCHANT_PROFILE.ordersThisMonth;
  const quota = MERCHANT_PROFILE.ordersQuota;
  const pct = Math.min(100, Math.round((used / quota) * 100));

  return (
    <div>
      <DashPageHeading
        tone="merchant"
        kicker={t.merchantDash.kicker}
        title={`${t.merchantDash.hello}, ${MERCHANT_PROFILE.name}`}
        action={
          <Link
            href="/merchant/options"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[#E11D48] px-4 text-[13px] font-semibold text-white"
          >
            {t.merchantDash.createSet}
          </Link>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <DashStat tone="merchant" label={t.merchantDash.activeSets} value={String(activeSets)} icon={<Layers className="h-4 w-4" />} />
        <article className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-white/45">{t.merchantDash.ordersMonth}</p>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#E11D48]/15 text-[#E11D48]">
              <ShoppingBag className="h-4 w-4" />
            </span>
          </div>
          <p className="font-poppins mt-4 text-[1.75rem] font-semibold tracking-tight">
            {used}
            <span className="text-base font-medium text-white/35">/{quota}</span>
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
            <div className="h-full rounded-full bg-[#E11D48]" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-[11px] text-white/40">{pct}{t.merchantDash.quotaOf}</p>
        </article>
        <DashStat
          tone="merchant"
          label={t.merchantDash.files}
          value={String(MERCHANT_PROFILE.filesToDownload)}
          icon={<Download className="h-4 w-4" />}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-5">
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-poppins text-base font-semibold">{t.merchantDash.activity}</h2>
            <Link href="/merchant/orders" className="text-[12px] text-white/45 hover:text-white">
              {t.merchantDash.seeAll}
            </Link>
          </div>
          <ul className="divide-y divide-white/[0.06]">
            {latest.map((order) => (
              <li key={order.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-[13px] font-medium">{order.id}</p>
                  <p className="text-[12px] text-white/40">
                    {order.customer} · {order.dateLabel}
                  </p>
                </div>
                <span className="rounded-md border border-white/10 px-2 py-0.5 text-[11px] text-white/60">
                  {CHANNEL_LABEL[order.channel]}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-poppins text-base font-semibold">{t.merchantDash.channels}</h2>
            <Link href="/merchant/integrations" className="text-[12px] text-white/45 hover:text-white">
              {t.merchantDash.manage}
            </Link>
          </div>
          <ul className="space-y-3">
            {CHANNELS.map((channel) => (
              <li key={channel.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] px-3 py-2.5">
                <div>
                  <p className="text-[13px] font-medium">{CHANNEL_LABEL[channel.id]}</p>
                  <p className="text-[11px] text-white/40">
                    {t.merchantDash.ordersCount(channel.orders)}
                  </p>
                </div>
                <span
                  className={`h-2 w-2 rounded-full ${channel.connected ? "bg-emerald-400" : "bg-white/25"}`}
                  aria-label={channel.connected ? t.merchantDash.connected : t.merchantDash.disconnected}
                />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
