"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, ClipboardCheck, Package, Printer, RefreshCw, Truck } from "lucide-react";
import Link from "next/link";
import { useLandingLocale } from "@/components/landing/LandingLocale";
import { getWorkshopHistoryAction, getWorkshopQueueAction, listTikTokProvidersAction, syncShopifyFulfillmentAction, syncTikTokTrackingAction, updateWorkshopOrderAction, type WorkshopOrder } from "@/lib/order-actions";

const stages = ["printing", "inspection", "packing", "shipped"] as const;
const icons = [Printer, ClipboardCheck, Package, Truck];

export function WorkshopDashboard() {
  const { locale } = useLandingLocale();
  const fr = locale === "fr";
  const copy = fr ? {
    title: "Atelier", subtitle: "Organisez les commandes approuvées et suivez chaque étape.", stages: ["Impression", "Contrôle qualité", "Emballage", "Expédiée"],
    operator: "Opérateur", unassigned: "Non attribué", carrier: "Transporteur", tracking: "Numéro de suivi", save: "Enregistrer", orders: "File de production", empty: "Aucune commande approuvée dans la file.", refresh: "Actualiser", history: "Commandes", saved: "Modifications enregistrées", error: "Impossible de charger l’atelier.",
  } : {
    title: "Workshop", subtitle: "Organize approved orders and track every production stage.", stages: ["Printing", "Quality inspection", "Packing", "Shipped"],
    operator: "Operator", unassigned: "Unassigned", carrier: "Carrier", tracking: "Tracking number", save: "Save changes", orders: "Production queue", empty: "No approved orders in the queue.", refresh: "Refresh", history: "Orders", saved: "Changes saved", error: "Could not load the workshop.",
  };
  const [orders, setOrders] = useState<WorkshopOrder[]>([]);
  const [operators, setOperators] = useState<{ id: string; email: string }[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { operator: string | null; stage: WorkshopOrder["workshop_stage"]; carrier: string; tracking: string }>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const [providerOrder, setProviderOrder] = useState<string | null>(null);
  const [providers, setProviders] = useState<{ id: string; name: string }[]>([]);
  const [providerId, setProviderId] = useState("");
  async function loadProviders(id: string) {
    setBusy(id); setMessage(null); setProviderOrder(null); setProviders([]); setProviderId("");
    const result = await listTikTokProvidersAction(id);
    if (result.error) setMessage(result.error);
    else { setProviders(result.data?.data ?? []); setProviderOrder(id); }
    setBusy(null);
  }
  async function syncTikTok(id: string) {
    if (!providerId || !window.confirm(fr ? "Mettre à jour le suivi TikTok Shop ?" : "Update tracking in TikTok Shop?")) return;
    setBusy(id); setMessage(null);
    const result = await syncTikTokTrackingAction(id, providerId);
    setProviderOrder(null); await load();
    setMessage(result.error ?? (fr ? "Suivi mis à jour sur TikTok Shop." : "Tracking updated on TikTok Shop."));
    setBusy(null);
  }
  const [events, setEvents] = useState<NonNullable<Awaited<ReturnType<typeof getWorkshopHistoryAction>>["data"]>["data"]>([]);
  async function openHistory(id: string) {
    if (historyId === id) { setHistoryId(null); return; }
    setHistoryId(id); setEvents([]);
    const result = await getWorkshopHistoryAction(id);
    if (result.error) setMessage(result.error);
    else setEvents(result.data?.data ?? []);
  }
  async function load() {
    setLoading(true);
    const result = await getWorkshopQueueAction();
    if (result.error) setMessage(result.error);
    else if (result.data) {
      setOrders(result.data.data); setOperators(result.data.operators);
      setDrafts(Object.fromEntries(result.data.data.map((o) => [o.id, { operator: o.workshop_operator, stage: o.workshop_stage, carrier: o.shipping_carrier ?? "", tracking: o.shipping_tracking ?? "" }])));
    }
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);
  async function sync(id: string) {
    const marketplace = orders.find((order) => order.id === id)?.platform === "walmart" ? "Walmart" : "Shopify";
    if (!window.confirm(fr ? `Envoyer le suivi et expédier cette commande sur ${marketplace} ? Cela peut déclencher une facturation.` : `Send tracking and mark this order shipped on ${marketplace}? This may trigger a charge.`)) return;
    setBusy(id); setMessage(null);
    const result = await syncShopifyFulfillmentAction(id);
    await load();
    setMessage(result.error ?? (fr ? `Expédition synchronisée avec ${marketplace}.` : `Shipment synced to ${marketplace}.`));
    setBusy(null);
  }
  async function save(id: string) {
    setBusy(id); setMessage(null);
    const result = await updateWorkshopOrderAction(id, drafts[id]);
    if (result.error) setMessage(result.error);
    else { await load(); setMessage(copy.saved); }
    setBusy(null);
  }
  function patch(id: string, value: Partial<(typeof drafts)[string]>) { setDrafts((current) => ({ ...current, [id]: { ...current[id], ...value } })); }
  return <div className="space-y-6 text-white">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-semibold uppercase tracking-[.2em] text-[#4ade80]">CustomifyPro</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{copy.title}</h1><p className="mt-2 text-sm text-white/55">{copy.subtitle}</p></div>
      <div className="flex gap-2"><Link href="/merchant/orders" className="rounded-xl border border-white/15 px-3 py-2 text-sm text-white/70">{copy.history}</Link><button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-sm"><RefreshCw size={15} />{copy.refresh}</button></div>
    </div>
    {message ? <p role="status" className="rounded-xl border border-white/15 bg-white/5 p-3 text-sm">{message}</p> : null}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stages.map((stage, i) => { const Icon = icons[i]; return <div key={stage} className="rounded-2xl border border-[#264333] bg-[#101e16] p-4"><Icon className="text-[#4ade80]" size={19} /><p className="mt-3 text-2xl font-semibold">{orders.filter((o) => o.workshop_stage === stage).length}</p><p className="text-xs text-white/55">{copy.stages[i]}</p></div>; })}</div>
    <h2 className="text-lg font-semibold">{copy.orders}</h2>
    {loading ? <p className="text-sm text-white/50">…</p> : !orders.length ? <p className="rounded-2xl border border-white/10 bg-white/5 p-6 text-sm text-white/55">{copy.empty}</p> : orders.map((o) => {
      const draft = drafts[o.id]; if (!draft) return null;
      const shipped = o.workshop_stage === "shipped";
      return <article key={o.id} className="space-y-4 rounded-2xl border border-white/10 bg-[#101a14] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold">#{o.external_order_id}</p><p className="mt-1 text-xs uppercase text-white/45">{o.platform}</p></div><Link href="/merchant/orders" className="inline-flex items-center gap-1 text-xs text-[#86efac]">{copy.history}<ArrowRight size={13} /></Link></div>
        <div className="grid grid-cols-4 gap-1.5">{stages.map((stage, i) => <div key={stage} className={`rounded-lg px-2 py-2 text-center text-[11px] ${i <= stages.indexOf(o.workshop_stage) ? "bg-[#22c55e]/15 text-[#86efac]" : "bg-white/5 text-white/40"}`}>{i < stages.indexOf(o.workshop_stage) ? <Check size={12} className="mx-auto" /> : null}{copy.stages[i]}</div>)}</div>
        {!shipped ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs text-white/60">{copy.operator}<select value={draft.operator ?? ""} onChange={(e) => patch(o.id, { operator: e.target.value || null })} className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#17251c] px-2 text-sm text-white"><option value="">{copy.unassigned}</option>{operators.map((u) => <option key={u.id} value={u.id}>{u.email}</option>)}</select></label>
          <label className="text-xs text-white/60">{copy.title}<select value={draft.stage} onChange={(e) => patch(o.id, { stage: e.target.value as typeof draft.stage })} className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#17251c] px-2 text-sm text-white">{stages.map((s, i) => <option key={s} value={s} disabled={i > stages.indexOf(o.workshop_stage) + 1}>{copy.stages[i]}</option>)}</select></label>
          {([['carrier', copy.carrier], ['tracking', copy.tracking]] as const).map(([key, label]) => <label key={key} className="text-xs text-white/60">{label}<input value={draft[key]} onChange={(e) => patch(o.id, { [key]: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#17251c] px-2 text-sm text-white" /></label>)}
          <button onClick={() => void save(o.id)} disabled={busy === o.id} className="rounded-lg bg-[#4ade80] px-3 py-2 text-sm font-semibold text-[#052414] disabled:opacity-50">{copy.save}</button>
        </div> : <p className="text-sm text-white/60">{o.shipping_carrier} · {o.shipping_tracking}</p>}
        {shipped && (o.platform === "shopify" || o.platform === "walmart" ? <div className="space-y-2">
          {o.marketplace_sync_state === "synced" ? <p className="text-sm text-[#86efac]">{fr ? "Synchronisé avec la plateforme" : "Synced to marketplace"}</p>
          : o.marketplace_sync_state === "unknown" || o.marketplace_sync_state === "sending" ? <p className="text-sm text-amber-300">{fr ? "Vérifiez l’expédition sur la plateforme avant de réessayer." : "Check the marketplace before retrying this shipment."}</p>
          : <button type="button" disabled={busy === o.id} onClick={() => void sync(o.id)} className="rounded-lg bg-[#4ade80] px-3 py-2 text-sm font-semibold text-[#052414] disabled:opacity-50">{fr ? "Synchroniser avec" : "Sync to"} {o.platform === "shopify" ? "Shopify" : "Walmart"}</button>}
        </div> : o.platform === "tiktok" ? <div className="space-y-2">
          {o.marketplace_sync_state === "synced" ? <p className="text-sm text-[#86efac]">{fr ? "Suivi synchronisé" : "Tracking synced"}</p>
          : o.marketplace_sync_state === "unknown" || o.marketplace_sync_state === "sending" ? <p className="text-sm text-amber-300">{fr ? "Vérifiez TikTok Shop avant de réessayer." : "Check TikTok Shop before retrying."}</p>
          : providerOrder === o.id ? <>
            <p className="text-xs text-white/60">{fr ? "Pour une commande déjà expédiée par le vendeur. Choisissez le transporteur." : "For an already shipped seller order. Choose the carrier."}</p>
            <select value={providerId} onChange={(e) => setProviderId(e.target.value)} className="rounded-lg border border-white/15 bg-[#17251c] p-2 text-sm">
              <option value="">{fr ? "Choisir un transporteur" : "Select carrier"}</option>
              {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button disabled={!providerId || busy === o.id} onClick={() => void syncTikTok(o.id)} className="ml-2 rounded-lg bg-[#4ade80] px-3 py-2 text-sm font-semibold text-[#052414] disabled:opacity-50">{fr ? "Mettre à jour" : "Update tracking"}</button>
          </> : <button disabled={busy === o.id} onClick={() => void loadProviders(o.id)} className="rounded-lg bg-[#4ade80] px-3 py-2 text-sm font-semibold text-[#052414] disabled:opacity-50">{fr ? "Mettre à jour le suivi TikTok" : "Update TikTok tracking"}</button>}
        </div> : o.platform !== "manual" ? <p className="text-xs text-white/60">{fr ? "Ajoutez le suivi manuellement dans la marketplace." : "Add tracking manually in the marketplace."}</p> : null)}
        <button type="button" onClick={() => void openHistory(o.id)} className="text-xs text-[#86efac] underline">{fr ? "Historique de l’atelier" : "Workshop activity"}</button>
        {historyId === o.id ? <ul className="space-y-2 rounded-xl border border-white/10 p-3 text-xs text-white/65">{events.length ? events.map((event, i) => <li key={i}>
          {copy.stages[stages.indexOf(event.details.stage)]} · {new Date(event.created_at).toLocaleString()} · {event.actor ?? "—"}
        </li>) : <li>—</li>}</ul> : null}
      </article>;
    })}
  </div>;
}
