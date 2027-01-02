"use client";

import { useEffect, useMemo, useState } from "react";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { cn } from "@/lib/cn";
import { activeOptionSetCount, OPTION_SETS, type OptionSet } from "@/lib/mock-merchant";
import { getMerchantDashboardSummaryAction, type MerchantDashboardSummary } from "@/lib/order-actions";
import { getTenantConfigAction } from "@/lib/tenant-config-actions";
import type { Order, OrderStatus } from "@/lib/types";
import { ArrowRight, Cable, Check, Clock3, Layers3, Plus, RefreshCw, ShoppingBag, Store } from "lucide-react";
import Link from "next/link";

const CHANNEL_META = [
  { id: "shopify" as const, label: "Shopify", color: "#16834c" },
  { id: "tiktok" as const, label: "TikTok Shop", color: "#497457" },
  { id: "walmart" as const, label: "Walmart", color: "#a6d957" },
];

const PREVIEW_SUMMARY: MerchantDashboardSummary = {
  totalOrders: 842,
  ordersThisMonth: 186,
  ordersQuota: 300,
  statusCounts: { received: 18, customizing: 12, ready: 20, sent_to_workshop: 8, fulfilled: 127, error: 1 },
  channels: { shopify: 93, tiktok: 55, walmart: 38, etsy: 0 },
  latestOrders: [
    { id: "preview-1", platform: "shopify", external_order_id: "CP-1048", status: "received", marketplace_status: "PAID", customer_name: "Client démo", customer_email: null, line_items: [{ productTitle: "Mug photo", quantity: 1, customization: { text: "Emma", font: "Script" } }], placed_at: "2026-12-08T10:42:00.000Z", created_at: "2026-12-08T10:42:00.000Z", customizations: [] },
    { id: "preview-2", platform: "tiktok", external_order_id: "TT-0826", status: "customizing", marketplace_status: "PAID", customer_name: "Client démo", customer_email: null, line_items: [{ productTitle: "T-shirt personnalisé", quantity: 1, customization: { text: "LEO", font: "Sans" } }], placed_at: "2026-12-08T09:18:00.000Z", created_at: "2026-12-08T09:18:00.000Z", customizations: [] },
    { id: "preview-3", platform: "walmart", external_order_id: "WM-0312", status: "ready", marketplace_status: "PAID", customer_name: "Client démo", customer_email: null, line_items: [{ productTitle: "Coque personnalisée", quantity: 1 }], placed_at: "2026-12-08T08:35:00.000Z", created_at: "2026-12-08T08:35:00.000Z", customizations: [] },
  ],
};

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function MetricCard({ label, value, note, icon }: { label: string; value: string; note: string; icon: React.ReactNode }) {
  return (
    <article className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5 shadow-[0_12px_36px_rgba(0,0,0,.16)] transition hover:border-[#22c55e]/20">
      <div className="flex items-start justify-between gap-3"><p className="text-[12px] font-medium text-white/50">{label}</p><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#22c55e]/10 text-[#4ade80]">{icon}</span></div>
      <p className="mt-3 text-[1.8rem] font-semibold tracking-[-0.04em] text-white">{value}</p>
      <p className="mt-1 text-[11px] text-white/35">{note}</p>
    </article>
  );
}

export function MerchantDashboardView({ merchantName, preview = false }: { merchantName: string; preview?: boolean }) {
  const t = useAppCopy();
  const [summary, setSummary] = useState<MerchantDashboardSummary | null>(preview ? PREVIEW_SUMMARY : null);
  const [loading, setLoading] = useState(!preview);
  const [error, setError] = useState<string | null>(null);
  const [optionSets, setOptionSets] = useState<OptionSet[]>(preview ? OPTION_SETS : []);

  async function refresh() {
    setLoading(true);
    const result = await getMerchantDashboardSummaryAction();
    if (result.error) setError(result.error);
    else {
      setError(null);
      setSummary(result.data ?? null);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (preview) return;
    void refresh();
    void getTenantConfigAction<OptionSet[]>("option_sets").then((result) => {
      if (!result.error && result.data) setOptionSets(result.data);
    });
  }, [preview]);

  const activeSets = activeOptionSetCount(optionSets);
  const ordersThisMonth = summary?.ordersThisMonth ?? 0;
  const quota = summary?.ordersQuota ?? null;
  const quotaPct = quota && quota > 0 ? Math.min(100, Math.round((ordersThisMonth / quota) * 100)) : 0;
  const channelTotal = summary ? CHANNEL_META.reduce((total, channel) => total + summary.channels[channel.id], 0) : 0;
  const received = summary?.statusCounts.received ?? 0;
  const customizing = summary?.statusCounts.customizing ?? 0;
  const ready = summary?.statusCounts.ready ?? 0;
  const sent = summary?.statusCounts.sent_to_workshop ?? 0;
  const fulfilled = summary?.statusCounts.fulfilled ?? 0;
  const pendingCount = received + customizing;
  const readyCount = ready + sent + fulfilled;
  const resolvedCount = pendingCount + readyCount + (summary?.statusCounts.error ?? 0);
  const readyPct = Math.round((readyCount / Math.max(1, resolvedCount)) * 100);
  const donut = useMemo(() => {
    let cursor = 0;
    return CHANNEL_META.map((channel) => {
      const value = summary?.channels[channel.id] ?? 0;
      const start = cursor;
      cursor += channelTotal ? (value / channelTotal) * 100 : 0;
      return { ...channel, value, start, end: cursor };
    });
  }, [summary, channelTotal]);
  const donutBackground = channelTotal
    ? `conic-gradient(${donut.map(({ color, start, end }) => `${color} ${start}% ${end}%`).join(", ")})`
    : "conic-gradient(rgba(255,255,255,.08) 0% 100%)";

  return (
    <div className="mx-auto max-w-[1500px] space-y-5 text-white">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#4ade80]">{t.merchantDash.kicker}</p><h1 className="mt-1.5 text-[1.7rem] font-semibold tracking-[-0.04em] sm:text-[2rem]">{t.merchantDash.hello}, {merchantName}</h1><p className="mt-1 text-[13px] text-white/45">{t.merchantDash.subtitle}</p></div>
        {!preview ? <div className="flex items-center gap-2 self-start sm:self-auto">
          <button type="button" onClick={() => void refresh()} disabled={loading} aria-label={t.merchantOrders.refresh} className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-white/60 transition hover:border-white/20 hover:text-white disabled:opacity-50"><RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} /></button>
          <Link href="/merchant/options" className="landing-cta inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-[13px] font-semibold text-[#06120a] shadow-sm"><Plus size={16} /> {t.merchantDash.createSet}</Link>
        </div> : null}
      </div>

      {error ? <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200">{error}</p> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard label={t.merchantDash.activeSets} value={String(activeSets)} note={`${optionSets.length} ${t.merchantDash.setsConfigured}`} icon={<Layers3 size={17} />} />
        <article className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5 shadow-[0_12px_36px_rgba(0,0,0,.16)] transition hover:border-[#22c55e]/20">
          <div className="flex items-start justify-between gap-3"><p className="text-[12px] font-medium text-white/50">{t.merchantDash.ordersMonth}</p><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#22c55e]/10 text-[#4ade80]"><ShoppingBag size={17} /></span></div>
          <p className="mt-3 text-[1.8rem] font-semibold tracking-[-0.04em]">{loading ? "—" : ordersThisMonth}{quota ? <span className="ml-1 text-base font-medium text-white/35">/ {quota}</span> : null}</p>
          {quota ? <><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]"><div className="h-full rounded-full bg-[#4ade80] transition-all" style={{ width: `${quotaPct}%` }} /></div><p className="mt-2 text-[11px] text-white/35">{quotaPct}{t.merchantDash.quotaOf}</p></> : <p className="mt-2 text-[11px] text-white/35">{t.merchantDash.ordersMonth}</p>}
        </article>
        <MetricCard label={t.merchantDash.files} value={loading ? "—" : String(ready + sent)} note={t.merchantOrders.readyCount} icon={<ShoppingBag size={17} />} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,.8fr)]">
        <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101411] shadow-[0_12px_36px_rgba(0,0,0,.16)]">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4"><div><h2 className="text-[14px] font-semibold">{t.merchantDash.latestTransactions}</h2><p className="mt-0.5 text-[11px] text-white/35">{t.merchantDash.activity}</p></div>{preview ? <span className="text-[12px] font-medium text-[#4ade80]">{t.merchantDash.seeAll}<ArrowRight className="ml-1 inline" size={14} /></span> : <Link href="/merchant/orders" className="inline-flex items-center gap-1 text-[12px] font-medium text-[#4ade80] hover:text-[#86efac]">{t.merchantDash.seeAll}<ArrowRight size={14} /></Link>}</div>
          <div className="divide-y divide-white/[0.06]">
            {loading ? <p className="px-5 py-8 text-center text-xs text-white/40">{t.merchantOrders.loading}</p> : summary?.latestOrders.length ? summary.latestOrders.map((order: Order) => {
              const channel = CHANNEL_META.find((item) => item.id === order.platform);
              const customer = order.customer_name || order.customer_email || "Client";
              const blocked = isMarketplaceOrderBlocked(order);
              return <div key={order.id} className="flex items-center gap-3 px-5 py-3.5"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#22c55e]/10 text-[#4ade80]"><ShoppingBag size={16} /></span><div className="min-w-0 flex-1"><p className="truncate text-[12px] font-semibold">#{order.external_order_id} <span className="font-normal text-white/55">· {customer}</span></p><p className="mt-0.5 text-[11px] text-white/35">{channel?.label ?? order.platform} · {dateLabel(order.placed_at)}</p></div><span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium", blocked ? "bg-amber-300/[0.08] text-amber-100" : order.status === "ready" || order.status === "sent_to_workshop" || order.status === "fulfilled" ? "bg-[#22c55e]/10 text-[#86efac]" : "bg-white/[0.06] text-white/55")}>{blocked ? <Clock3 size={11} /> : order.status === "ready" || order.status === "sent_to_workshop" || order.status === "fulfilled" ? <Check size={11} /> : <Clock3 size={11} />}{t.orderStatus[order.status as OrderStatus]}</span></div>;
            }) : <div className="px-5 py-8 text-center"><p className="text-xs text-white/40">{t.merchantOrders.empty}</p><Link href="/merchant/integrations" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#4ade80]">{t.merchantOrders.openIntegrations}<ArrowRight size={13} /></Link></div>}
          </div>
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5 shadow-[0_12px_36px_rgba(0,0,0,.16)]">
          <div className="flex items-center justify-between"><div><h2 className="text-[14px] font-semibold">{t.merchantDash.orderSplit}</h2><p className="mt-0.5 text-[11px] text-white/35">{t.merchantDash.channels}</p></div><Link href="/merchant/integrations" aria-label={t.merchantDash.manage} className="grid h-8 w-8 place-items-center rounded-lg text-white/45 hover:bg-white/[0.06]"><Cable size={16} /></Link></div>
          <div className="flex items-center justify-center py-5"><div className="relative grid h-40 w-40 place-items-center rounded-full" style={{ background: donutBackground }}><div className="grid h-[116px] w-[116px] content-center justify-items-center rounded-full bg-[#101411]"><span className="text-[1.65rem] font-semibold tracking-tight">{loading ? "—" : channelTotal}</span><span className="text-[10px] text-white/40">{t.merchantDash.ordersMonth}</span></div></div></div>
          <ul className="space-y-3">{CHANNEL_META.map((channel) => <li key={channel.id} className="flex items-center justify-between text-[12px]"><span className="flex items-center gap-2 text-white/65"><i className="h-2.5 w-2.5 rounded-full" style={{ background: channel.color }} />{channel.label}</span><span className="font-semibold text-white/85">{loading ? "—" : summary?.channels[channel.id] ?? 0}<span className="ml-1 font-normal text-white/35">{channelTotal ? `${Math.round(((summary?.channels[channel.id] ?? 0) / channelTotal) * 100)}%` : "0%"}</span></span></li>)}</ul>
          {preview ? <span className="mt-5 flex h-9 items-center justify-center rounded-lg border border-white/10 text-[12px] font-medium text-white/65">{t.merchantDash.manage}</span> : <Link href="/merchant/integrations" className="mt-5 flex h-9 items-center justify-center rounded-lg border border-white/10 text-[12px] font-medium text-white/65 transition hover:bg-white/[0.05]">{t.merchantDash.manage}</Link>}
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5 shadow-[0_12px_36px_rgba(0,0,0,.16)]"><div className="flex items-center justify-between"><div><h2 className="text-[14px] font-semibold">{t.merchantDash.orderStatus}</h2><p className="mt-0.5 text-[11px] text-white/35">{loading ? "—" : summary?.totalOrders ?? 0} {t.merchantDash.latestTransactions.toLowerCase()}</p></div><Store size={18} className="text-[#4ade80]" /></div><div className="mt-5 flex items-center justify-between text-[12px]"><span className="text-white/60">{t.merchantOrders.readyCount}</span><strong>{loading ? "—" : readyCount}</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.08]"><div className="h-full rounded-full bg-[#4ade80] transition-all" style={{ width: `${loading ? 0 : readyPct}%` }} /></div><div className="mt-3 flex justify-between text-[11px] text-white/40"><span>{t.merchantOrders.pending}: {loading ? "—" : pendingCount}</span><span>{readyPct}%</span></div></section>
        <section className="relative overflow-hidden rounded-2xl bg-[#0a5337] p-5 text-white shadow-[0_12px_32px_rgba(10,83,55,.14)] sm:p-6"><div aria-hidden className="absolute -right-8 -top-12 h-44 w-44 rounded-full border-[24px] border-white/[0.06]" /><div className="relative"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10"><Layers3 size={17} /></span><h2 className="mt-4 text-lg font-semibold">{t.merchantDash.readyForProduction}</h2><p className="mt-1 max-w-lg text-[12px] leading-relaxed text-white/65">{t.merchantDash.readyForProductionBody}</p>{preview ? <span className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[#a8e45b] px-3.5 text-[12px] font-semibold text-[#17321d]">{t.merchantDash.openOptions}<ArrowRight size={14} /></span> : <Link href="/merchant/options" className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[#a8e45b] px-3.5 text-[12px] font-semibold text-[#17321d] transition hover:bg-[#baf078]">{t.merchantDash.openOptions}<ArrowRight size={14} /></Link>}</div></section>
      </div>
    </div>
  );
}

function isMarketplaceOrderBlocked(order: Order) {
  const status = String(order.marketplace_status ?? "").toUpperCase();
  if (order.platform === "tiktok") return ["UNPAID", "ON_HOLD", "CANCELLED"].includes(status);
  if (order.platform === "shopify") return ["CANCELLED", "PENDING", "AUTHORIZED", "EXPIRED", "PARTIALLY_PAID", "PARTIALLY_REFUNDED", "REFUNDED", "VOIDED"].includes(status);
  if (order.platform === "walmart") return ["CANCELLED", "FRAUD_CANCEL", "PO_LINE_AUTOCANCELLED"].includes(status);
  return false;
}
