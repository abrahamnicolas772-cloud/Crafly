"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowDownToLine, Clock3, PackageCheck, RefreshCw, ShoppingBag } from "lucide-react";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { StatusBadge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { CHANNEL_LABELS, FILTER_PILLS, matchesFilter, type OrderFilter } from "@/lib/order-labels";
import { getOrderReviewHistoryAction, listMerchantOrdersAction, replaceOrderProductionFileAction, reviewMerchantOrderAction, updateMerchantOrderStatusAction, type ReviewEvent } from "@/lib/order-actions";
import type { Order, OrderLineItem, OrderStatus } from "@/lib/types";
import { MerchantToast, useMerchantToast } from "./MerchantToast";
import { fetchProductionFile, orderProductionFiles, productionFileOwner, productionZip, saveBlob } from "@/lib/production-download";
import { uploadProductionPng, type ProductionFile } from "@/components/studio/production-export";

const statusIds: OrderStatus[] = ["received", "customizing", "ready", "sent_to_workshop", "fulfilled", "error"];

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function productionFile(order: Order) {
  const rawLines = order.line_items ?? [];
  const customizations = order.customizations ?? [];
  const count = Math.max(rawLines.length, customizations.length);
  const items = Array.from({ length: count }, (_, index) => {
    const raw = rawLines[index] as OrderLineItem | undefined;
    const customization = customizations[index];
    const extra = customization?.extra ?? {};
    return {
      product: customization?.product_title || raw?.productTitle || "Produit personnalisé",
      sku: customization?.product_id || raw?.externalProductId || null,
      quantity: extra.quantity ?? raw?.quantity ?? 1,
      personalization: {
        text: customization?.customer_text ?? raw?.customization?.text ?? null,
        font: customization?.font ?? raw?.customization?.font ?? null,
        imageUrl: extra.imageUrl ?? raw?.customization?.imageUrl ?? null,
        options: extra.extraFields ?? raw?.customization?.extraFields ?? {},
      },
    };
  });

  return {
    format: "crafly-production-v1",
    order: order.external_order_id,
    channel: order.platform,
    receivedAt: order.placed_at,
    status: order.status,
    marketplaceStatus: order.marketplace_status ?? null,
    items,
  };
}

export function MerchantOrders() {
  const t = useAppCopy();
  const { message, toast } = useMerchantToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [loading, setLoading] = useState(true);
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportOrder, setExportOrder] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [reviewOrder, setReviewOrder] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [history, setHistory] = useState<ReviewEvent[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    const result = await listMerchantOrdersAction();
    if (result.error) setError(result.error);
    else {
      setError(null);
      setOrders(result.data ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    void refresh();
  }, []);

  const filters = FILTER_PILLS.map((item) => ({
    ...item,
    label: item.id === "all" ? t.merchantOrders.all : item.id === "pending" ? t.merchantOrders.pending : item.id === "production" ? t.merchantOrders.production : t.merchantOrders.shipped,
  }));
  const rows = useMemo(() => orders.filter((order) => matchesFilter(order.status, filter)), [orders, filter]);
  const todoCount = orders.filter((order) => order.status === "received" || order.status === "customizing").length;
  const readyCount = orders.filter((order) => order.status === "ready" || order.status === "sent_to_workshop").length;
  const completedCount = orders.filter((order) => order.status === "fulfilled").length;

  function download(order: Order) {
    if (isMarketplaceOrderBlocked(order)) return;
    const blob = new Blob([JSON.stringify(productionFile(order), null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeId = order.external_order_id.replace(/[^a-zA-Z0-9_-]/g, "-");
    link.href = url;
    link.download = `customifypro-production-${safeId}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(t.merchantOrders.toast);
  }

  async function downloadPng(order: Order, file?: ReturnType<typeof orderProductionFiles>[number]) {
    if (isMarketplaceOrderBlocked(order) || downloading) return;
    setDownloading(true);
    try {
      const files = orderProductionFiles(order);
      if (file) saveBlob(await fetchProductionFile(file), file.name);
      else saveBlob(await productionZip(files), `customifypro-${order.external_order_id.replace(/[^a-zA-Z0-9_-]/g, "-")}.zip`);
      toast(t.merchantOrders.toast);
    } catch { setError(t.merchantOrders.exportError); }
    finally { setDownloading(false); }
  }

  function isMarketplaceOrderBlocked(order: Order) {
    const status = String(order.marketplace_status ?? "").toUpperCase();
    return order.platform === "tiktok"
      ? ["UNPAID", "ON_HOLD", "CANCELLED"].includes(status)
      : order.platform === "shopify"
        ? ["CANCELLED", "PENDING", "AUTHORIZED", "EXPIRED", "PARTIALLY_PAID", "PARTIALLY_REFUNDED", "REFUNDED", "VOIDED"].includes(status)
        : order.platform === "walmart"
          ? ["CANCELLED", "FRAUD_CANCEL", "PO_LINE_AUTOCANCELLED"].includes(status)
          : order.platform === "manual"
            ? status === "PAYMENT_PENDING"
          : false;
  }

  async function updateStatus(orderId: string, status: OrderStatus) {
    setBusyOrder(orderId);
    const result = await updateMerchantOrderStatusAction(orderId, status);
    if (result.error) setError(result.error);
    else {
      setError(null);
      setOrders((current) => current.map((order) => order.id === orderId ? { ...order, status } : order));
      toast(t.merchantOrders.statusSaved);
    }
    setBusyOrder(null);
  }

  async function review(order: Order, decision: "approved" | "changes_requested") {
    if (decision === "changes_requested" && !reviewNote.trim()) { setError(t.merchantOrders.reviewNote); return; }
    setBusyOrder(order.id);
    const result = await reviewMerchantOrderAction(order.id, decision, reviewNote);
    if (result.error) setError(result.error);
    else if (result.data) {
      setError(null);
      const updated = result.data;
      setOrders((current) => current.map((item) => item.id === order.id ? { ...item, ...updated } : item));
      setReviewNote(""); setReviewOrder(null); setPreviewId(null);
      toast(t.merchantOrders.reviewSaved);
    }
    setBusyOrder(null);
  }

  async function openReview(order: Order) {
    if (reviewOrder === order.id) { setReviewOrder(null); return; }
    setReviewOrder(order.id); setReviewNote(""); setPreviewId(null); setHistory([]); setHistoryLoading(true);
    const result = await getOrderReviewHistoryAction(order.id);
    if (result.error) setError(result.error);
    else setHistory(result.data?.data ?? []);
    setHistoryLoading(false);
  }

  async function replaceFile(order: Order, file: ProductionFile, replacement?: File) {
    if (!replacement) return;
    const owner = productionFileOwner(order, file.id);
    if (!owner || replacement.type !== "image/png" || replacement.size > 50 * 1024 * 1024) { setError(t.merchantOrders.replaceError); return; }
    setBusyOrder(order.id);
    try {
      const bitmap = await createImageBitmap(replacement);
      const valid = bitmap.width === file.width && bitmap.height === file.height;
      bitmap.close();
      if (!valid) throw new Error(t.merchantOrders.replaceError);
      const id = await uploadProductionPng(replacement, file.side);
      const result = await replaceOrderProductionFileAction(order.id, owner, file.id, { ...file, id, warnings: [t.merchantOrders.recheckDpi] });
      if (result.error) throw new Error(result.error);
      setPreviewId(null); setError(null);
      await refresh();
      toast(t.merchantOrders.reviewSaved);
    } catch (error) { setError(error instanceof Error ? error.message : t.merchantOrders.replaceError); }
    finally { setBusyOrder(null); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ade80]">{t.merchantOrders.kicker}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{t.merchantOrders.title}</h1>
          <p className="mt-2 text-sm text-white/50">{t.merchantOrders.lead}</p>
        </div>
        <button type="button" onClick={() => void refresh()} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white/70 transition hover:border-white/20 hover:text-white disabled:opacity-50">
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} /> {t.merchantOrders.refresh}
        </button>
      </div>

      {error ? <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200">{error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard icon={<ShoppingBag className="h-4 w-4" />} label={t.merchantOrders.receivedCount} value={orders.length} />
        <SummaryCard icon={<Clock3 className="h-4 w-4" />} label={t.merchantOrders.todoCount} value={todoCount} tone="amber" />
        <SummaryCard icon={<PackageCheck className="h-4 w-4" />} label={t.merchantOrders.readyCount} value={readyCount + completedCount} tone="green" />
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((item) => (
          <button key={item.id} type="button" onClick={() => setFilter(item.id)} className={cn("rounded-full border px-3 py-1.5 text-sm transition", filter === item.id ? "border-[#22c55e]/35 bg-[#22c55e]/15 text-[#86efac]" : "border-white/10 bg-white/[0.03] text-white/60 hover:text-white")}>
            {item.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#101411] shadow-[0_12px_36px_rgba(0,0,0,.14)]">
        <table className="w-full min-w-[900px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/[0.07] text-xs uppercase tracking-wide text-white/40">
              <th className="px-4 py-3 font-medium">ID / {t.merchantOrders.date}</th>
              <th className="px-4 py-3 font-medium">{t.merchantOrders.client}</th>
              <th className="px-4 py-3 font-medium">{t.merchantOrders.product}</th>
              <th className="px-4 py-3 font-medium">{t.merchantOrders.channel}</th>
              <th className="px-4 py-3 font-medium">{t.merchantOrders.status}</th>
              <th className="px-4 py-3 text-right font-medium">{t.merchantOrders.actions}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-white/45">{t.merchantOrders.loading}</td></tr>
            ) : rows.length ? rows.map((order) => {
              const customizations = order.customizations ?? [];
              const firstProduct = customizations[0]?.product_title || order.line_items?.[0]?.productTitle || "Produit personnalisé";
              const customer = order.customer_name || order.customer_email || (order.platform === "tiktok" ? "Client TikTok Shop" : order.platform === "walmart" ? "Client Walmart" : order.platform === "etsy" ? "Client Etsy" : order.platform === "manual" ? "Commande Studio" : "Client Shopify");
              const productionBlocked = isMarketplaceOrderBlocked(order);
              return (
                <tr key={order.id} className="border-b border-white/[0.05] last:border-0 hover:bg-white/[0.02]">
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-white">#{order.external_order_id}</p>
                    <p className="mt-1 text-xs text-white/40">{order.placed_label || dateLabel(order.placed_at)}</p>
                  </td>
                  <td className="max-w-52 truncate px-4 py-3.5 text-white/70" title={customer}>{customer}</td>
                  <td className="px-4 py-3.5">
                    <p className="max-w-64 truncate text-white/80" title={firstProduct}>{firstProduct}</p>
                    <p className="mt-1 text-xs text-white/40">{customizations.length || order.line_items?.length || 0} {t.merchantOrders.lines.toLowerCase()}</p>
                  </td>
                  <td className="px-4 py-3.5"><span className="rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-2.5 py-1 text-xs text-emerald-100">{CHANNEL_LABELS[order.platform] || order.platform}</span></td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-col items-start gap-2">
                      <StatusBadge status={order.status} />
                      {order.marketplace_status ? <span className={cn("rounded-full border px-2 py-0.5 text-[10px]", productionBlocked ? "border-amber-300/25 bg-amber-300/[0.08] text-amber-100" : "border-white/10 bg-white/[0.03] text-white/50")}>{order.platform === "manual" && order.marketplace_status === "PAYMENT_PENDING" ? t.studio.paymentPending : order.marketplace_status}{productionBlocked ? " · Production bloquée" : ""}</span> : null}
                      <select aria-label={`Statut commande ${order.external_order_id}`} value={order.status} disabled={busyOrder === order.id || productionBlocked} title={productionBlocked ? "Production bloquée : commande annulée, non réglée ou remboursée." : undefined} onChange={(event) => void updateStatus(order.id, event.target.value as OrderStatus)} className="max-w-44 rounded-lg border border-white/10 bg-[#0d110e] px-2 py-1.5 text-xs text-white/65 outline-none focus:border-[#22c55e]/40 disabled:opacity-40">
                        {statusIds.map((status) => <option key={status} value={status}>{t.orderStatus[status]}</option>)}
                      </select>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {orderProductionFiles(order).length ? <div className="mb-2 text-left">
                      <button type="button" disabled={productionBlocked} aria-expanded={reviewOrder === order.id}
                        onClick={() => void openReview(order)}
                        className="rounded-lg border border-white/10 px-3 py-2 text-xs text-white/80 hover:bg-white/10 disabled:opacity-35">
                        {t.merchantOrders.reviewTitle} · {order.production_review === "approved" ? t.merchantOrders.reviewApproved : order.production_review === "changes_requested" ? t.merchantOrders.reviewChanges : t.merchantOrders.reviewPending}
                      </button>
                      {reviewOrder === order.id && !productionBlocked ? <div className="mt-2 w-64 space-y-2 rounded-xl border border-white/10 bg-[#18221b] p-3">
                        {orderProductionFiles(order).map((file) => <div key={file.id}>
                          <button type="button" onClick={() => setPreviewId(previewId === file.id ? null : file.id)} className="text-xs text-[#a7f3c1] underline">{t.merchantOrders.previewFile} · {file.name}</button>
                          {previewId === file.id ? <img src={`/api/production-files/${file.id}`} alt={file.name} className="mt-2 max-h-48 w-full rounded-lg bg-white object-contain" /> : null}
                          {file.warnings.map((warning) => <p key={warning} className="text-[10px] text-amber-200">{warning}</p>)}
                          {!["sent_to_workshop", "fulfilled"].includes(order.status) ? <label className="mt-1 block cursor-pointer text-[10px] text-white/60 underline">
                            {t.merchantOrders.replaceFile}
                            <input type="file" accept="image/png" className="sr-only" disabled={busyOrder === order.id} onChange={(event) => { void replaceFile(order, file, event.target.files?.[0]); event.target.value = ""; }} />
                          </label> : null}
                        </div>)}
                        {order.production_review_note ? <p className="text-xs text-amber-200">{order.production_review_note}</p> : null}
                        <details className="rounded-lg border border-white/10 p-2 text-xs text-white/65">
                          <summary className="cursor-pointer">{t.merchantOrders.reviewHistory}</summary>
                          {historyLoading ? <p>{t.merchantOrders.loading}</p> : history.length ? <ul className="mt-2 space-y-2">
                            {history.map((event, index) => <li key={index} className="border-t border-white/10 pt-2">
                              <p>{event.decision === "approved" ? t.merchantOrders.reviewApproved : event.decision === "changes_requested" ? t.merchantOrders.reviewChanges : t.merchantOrders.replaceFile}</p>
                              <p className="text-[10px] text-white/45">{dateLabel(event.created_at)} · {event.reviewer ?? "—"}</p>
                              {event.note ? <p>{event.note}</p> : null}
                            </li>)}
                          </ul> : <p className="mt-2">{t.merchantOrders.noHistory}</p>}
                        </details>
                        {!["sent_to_workshop", "fulfilled"].includes(order.status) ? <>
                          <textarea value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} placeholder={t.merchantOrders.reviewNote} aria-label={t.merchantOrders.reviewNote} maxLength={1000} className="w-full rounded-lg border border-white/15 bg-[#101411] p-2 text-xs text-white" />
                          <div className="flex flex-wrap gap-1.5">
                            <button type="button" disabled={busyOrder === order.id} onClick={() => void review(order, "approved")} className="rounded-lg bg-[#22c55e]/20 px-2 py-1.5 text-xs text-[#a7f3c1]">{t.merchantOrders.approve}</button>
                            <button type="button" disabled={busyOrder === order.id || !reviewNote.trim()} onClick={() => void review(order, "changes_requested")} className="rounded-lg border border-amber-300/25 px-2 py-1.5 text-xs text-amber-200 disabled:opacity-35">{t.merchantOrders.requestChanges}</button>
                          </div>
                        </> : null}
                      </div> : null}
                    </div> : null}
                    <button type="button" disabled={productionBlocked} aria-expanded={exportOrder === order.id} onClick={() => setExportOrder(exportOrder === order.id ? null : order.id)} className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#22c55e]/20 bg-[#22c55e]/[0.06] px-3 py-2 text-xs font-medium text-[#a7f3c1] disabled:opacity-35">
                      <ArrowDownToLine className="h-3.5 w-3.5" /> {t.merchantOrders.downloaded}
                    </button>
                    {exportOrder === order.id && !productionBlocked ? <div className="mt-2 space-y-1.5 rounded-xl border border-white/10 bg-[#18221b] p-2 text-left">
                      {orderProductionFiles(order).length ? <>
                        {orderProductionFiles(order).map((file, index) => <div key={`${file.id}-${index}`}>
                          <button type="button" disabled={downloading} onClick={() => void downloadPng(order, file)} className="w-full rounded-lg px-2 py-1.5 text-left text-xs text-white/80 hover:bg-white/10">{file.name} · {file.width}×{file.height} · {file.dpi} DPI</button>
                          {file.warnings.map((warning) => <p key={warning} className="px-2 text-[10px] text-amber-200">{warning}</p>)}
                        </div>)}
                        <button type="button" disabled={downloading} onClick={() => void downloadPng(order)} className="w-full rounded-lg bg-[#22c55e]/15 px-2 py-1.5 text-left text-xs text-[#a7f3c1]">ZIP</button>
                      </> : <p className="text-xs text-amber-200">{t.merchantOrders.noPng}</p>}
                      <button type="button" onClick={() => download(order)} className="w-full px-2 py-1.5 text-left text-xs text-white/60">JSON</button>
                    </div> : null}
                  </td>
                </tr>
              );
            }) : (
              <tr>
                <td colSpan={6} className="px-4 py-14 text-center">
                  <div className="mx-auto max-w-sm">
                    <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-white/[0.03] text-white/45"><ShoppingBag className="h-5 w-5" /></span>
                    <p className="mt-3 text-sm font-medium text-white/80">{t.merchantOrders.empty}</p>
                    <p className="mt-1 text-xs leading-5 text-white/45">{t.merchantOrders.connectPrompt}</p>
                    <Link href="/merchant/integrations" className="landing-cta mt-4 inline-flex h-9 items-center rounded-lg px-3 text-xs font-semibold text-[#06120a]">{t.merchantOrders.openIntegrations}</Link>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <MerchantToast message={message} />
    </div>
  );
}

function SummaryCard({ icon, label, value, tone = "default" }: { icon: React.ReactNode; label: string; value: number; tone?: "default" | "amber" | "green" }) {
  const color = tone === "amber" ? "text-amber-200 bg-amber-300/[0.08]" : tone === "green" ? "text-[#86efac] bg-[#22c55e]/[0.08]" : "text-white/60 bg-white/[0.04]";
  return (
    <article className="rounded-2xl border border-white/[0.07] bg-[#101411] p-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs text-white/50">{label}</p>
        <span className={cn("grid h-8 w-8 place-items-center rounded-xl", color)}>{icon}</span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>
    </article>
  );
}
