"use client";

import { useEffect, useState } from "react";
import { Check, ExternalLink, LoaderCircle, PlugZap, RefreshCw, Store, Unplug } from "lucide-react";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { disconnectChannelAction, getChannelConnectionsAction, previewTikTokProductsAction, startEtsyConnectionAction, startShopifyConnectionAction, startTikTokShopConnectionAction, startWalmartConnectionAction, syncChannelOrdersAction } from "@/lib/integration-actions";
import { MerchantToast, useMerchantToast } from "./MerchantToast";

type Connection = { id: "shopify" | "tiktok" | "walmart" | "etsy"; configured?: boolean; status: string; connectedAt: string | null; lastSyncedAt: string | null; shop: string | null };
type PlanId = "starter" | "pro" | "scale";

export function MerchantIntegrations() {
  const t = useAppCopy();
  const { message, toast } = useMerchantToast();
  const [connections, setConnections] = useState<Connection[]>([]);
  const [plan, setPlan] = useState<PlanId>("starter");
  const [shop, setShop] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [products, setProducts] = useState<Array<{ id: string; title: string; status: string }> | null>(null);

  async function previewProducts() {
    setLoading(true);
    setError(null);
    try {
      const result = await previewTikTokProductsAction();
      if (result.error) setError(result.error);
      else setProducts(result.data?.data ?? []);
    } catch {
      setError("Unable to load TikTok Shop products. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function refresh() {
    setRefreshing(true);
    try {
      const result = await getChannelConnectionsAction();
      if (result.error) setError(result.error);
      else {
        setError(null);
        setConnections(result.data?.data ?? []);
        setPlan(result.data?.plan ?? "starter");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de rafraîchir les intégrations.");
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void refresh();
    const params = new URLSearchParams(window.location.search);
    const connectedParam = params.get("connected");
    if (connectedParam === "shopify") toast(t.merchantIntegrations.connectedWithImport(Number(params.get("imported")) || 0));
    if (connectedParam === "tiktok") toast(t.merchantIntegrations.connectedWithImport(Number(params.get("imported")) || 0));
    if (connectedParam === "walmart") toast("Boutique Walmart connectée. Vous pouvez synchroniser les commandes.");
    if (connectedParam === "etsy") toast("Boutique Etsy connectée. Vous pouvez synchroniser les commandes.");
    if (params.get("error")) setError(params.get("error")?.endsWith("_denied") ? "La connexion a été annulée." : params.get("error"));
    if (params.get("warning")) setWarning(params.get("warning"));
    for (const key of ["connected", "imported", "shop", "error", "warning"]) params.delete(key);
    const remainingQuery = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${remainingQuery ? `?${remainingQuery}` : ""}${window.location.hash}`);
  // A callback URL is only consumed once when the page is opened.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function connect(channel: "shopify" | "tiktok" | "walmart" | "etsy") {
    setError(null);
    setWarning(null);
    setLoading(true);
    try {
      const result = channel === "shopify"
        ? await startShopifyConnectionAction(shop)
        : channel === "tiktok"
          ? await startTikTokShopConnectionAction()
          : channel === "walmart" ? await startWalmartConnectionAction() : await startEtsyConnectionAction();
      if (result.error) setError(result.error);
      else if (result.data?.url) window.location.assign(result.data.url);
      else setError(`${channel === "shopify" ? "Shopify" : channel === "tiktok" ? "TikTok Shop" : channel === "walmart" ? "Walmart" : "Etsy"} n’a pas renvoyé son URL de connexion.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de démarrer la connexion.");
    } finally {
      setLoading(false);
    }
  }

  async function disconnect(channel: "shopify" | "tiktok" | "walmart" | "etsy") {
    setError(null);
    setLoading(true);
    try {
      const result = await disconnectChannelAction(channel);
      if (result.error) setError(result.error);
      else {
        if (channel === "tiktok") setProducts(null);
        toast(channel === "shopify" ? "Boutique Shopify déconnectée" : channel === "tiktok" ? "TikTok Shop déconnecté" : channel === "walmart" ? "Boutique Walmart déconnectée" : "Boutique Etsy déconnectée");
        await refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de déconnecter cette boutique.");
    } finally {
      setLoading(false);
    }
  }

  async function syncOrders(channel: "shopify" | "tiktok" | "walmart" | "etsy") {
    setError(null);
    setLoading(true);
    try {
      const result = await syncChannelOrdersAction(channel);
      if (result.error) setError(result.error);
      else {
        const name = channel === "shopify" ? "Shopify" : channel === "tiktok" ? "TikTok Shop" : channel === "walmart" ? "Walmart" : "Etsy";
        toast(`${result.data?.data.syncedOrders ?? 0} commande(s) ${name} synchronisée(s)`);
        setWarning(result.data?.data.warnings?.join(" ") || null);
        await refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "La synchronisation des commandes a échoué.");
    } finally {
      setLoading(false);
    }
  }

  const shopify = connections.find((connection) => connection.id === "shopify");
  const tiktok = connections.find((connection) => connection.id === "tiktok");
  const walmart = connections.find((connection) => connection.id === "walmart");
  const etsy = connections.find((connection) => connection.id === "etsy");
  const shopifyConnected = shopify?.status === "connected";
  const tiktokConnected = tiktok?.status === "connected";
  const walmartConnected = walmart?.status === "connected";
  const etsyConnected = etsy?.status === "connected";
  const etsyConfigured = etsy?.configured === true;
  const selectedChannel = connections.find((connection) => connection.status === "connected" || connection.status === "pending");
  const channelRestriction = (channel: Connection["id"]) => {
    if (plan === "starter" && channel !== "shopify") return "Le plan Starter inclut Shopify uniquement.";
    if (plan === "pro" && selectedChannel && selectedChannel.id !== channel) return `Le plan Pro inclut un seul canal. Déconnectez ${selectedChannel.id === "tiktok" ? "TikTok Shop" : selectedChannel.id === "walmart" ? "Walmart" : selectedChannel.id === "etsy" ? "Etsy" : "Shopify"} pour en choisir un autre.`;
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ade80]">Canaux de vente</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Intégrations</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/55">Reliez votre boutique pour recevoir les commandes personnalisées directement dans CustomifyPro.</p>
        </div>
        <button type="button" disabled={refreshing || loading} onClick={() => void refresh()} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.025] px-3.5 text-xs font-medium text-white/65 transition hover:border-[#4ade80]/25 hover:text-white disabled:cursor-wait disabled:opacity-50">
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} /> Actualiser
        </button>
      </div>
      {error ? <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200">{error}</p> : null}
      {warning ? <p role="status" className="rounded-xl border border-amber-300/20 bg-amber-300/[0.07] px-4 py-3 text-sm text-amber-100">{warning}</p> : null}
      <p className="rounded-xl border border-[#22c55e]/20 bg-[#22c55e]/[0.06] px-4 py-3 text-xs leading-5 text-white/70">
        {plan === "starter" ? "Starter : Shopify uniquement." : plan === "pro" ? `Pro : un seul canal au choix${selectedChannel ? ` — ${selectedChannel.id === "tiktok" ? "TikTok Shop" : selectedChannel.id === "walmart" ? "Walmart" : selectedChannel.id === "etsy" ? "Etsy" : "Shopify"} sélectionné` : " — choisissez Shopify, TikTok Shop, Walmart ou Etsy"}.` : "Scale : commandes illimitées et accès à tous les canaux."}
      </p>
      {tiktokConnected && (
        <section className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4">
          <button type="button" disabled={loading} onClick={() => void previewProducts()} className="rounded-lg border border-emerald-400/30 px-4 py-2 text-sm text-emerald-100">
            Preview TikTok Shop products
          </button>
          {products && (products.length ? (
            <ul className="mt-3 divide-y divide-white/10">
              {products.map((product) => <li key={product.id} className="py-2 text-sm text-white/80">{product.title || product.id} · {product.status}</li>)}
            </ul>
          ) : <p className="mt-3 text-sm text-white/60">No products returned for this authorized shop.</p>)}
        </section>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { id: "shopify", name: "Shopify", ready: true, detail: "Import automatique des commandes et des personnalisations." },
          { id: "tiktok", name: "TikTok Shop", ready: true, detail: "Commandes et personnalisations synchronisées depuis votre boutique TikTok Shop." },
          { id: "walmart", name: "Walmart", ready: true, detail: "Connectez votre compte vendeur pour importer les commandes." },
          { id: "etsy", name: "Etsy", ready: true, detail: "Importez les commandes Etsy autorisées directement dans votre espace de production." },
        ].map((channel) => (
          <article key={channel.id} className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5 shadow-[0_12px_36px_rgba(0,0,0,.14)] transition hover:border-[#22c55e]/20">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#22c55e]/10 text-[#4ade80]">
                  <Store className="h-4 w-4" />
                </span>
                <h2 className="text-lg font-semibold">{channel.name}</h2>
              </div>
              <span
                className={
                  (channel.id === "shopify" && shopifyConnected) || (channel.id === "tiktok" && tiktokConnected) || (channel.id === "walmart" && walmartConnected) || (channel.id === "etsy" && etsyConnected)
                    ? "rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-xs text-emerald-100"
                    : "rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-white/55"
                }
              >
                {channel.id === "shopify" ? shopifyConnected ? "Connecté" : "Non connecté" : channel.id === "tiktok" ? tiktokConnected ? "Connecté" : "Non connecté" : channel.id === "walmart" ? walmartConnected ? "Connecté" : "Non connecté" : etsyConnected ? "Connecté" : etsyConfigured ? "Non connecté" : "Configuration requise"}
              </span>
            </div>
            <p className="mt-5 min-h-10 text-sm leading-5 text-white/55">{channel.detail}</p>
            {channel.id === "shopify" ? (
              shopifyConnected ? (
                <div className="mt-5 space-y-3">
                  <p className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 text-sm text-white/75"><Check className="h-4 w-4 text-[#4ade80]" />{shopify?.shop}</p>
                  <p className="text-xs text-white/45">Dernière synchronisation : {shopify?.lastSyncedAt ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(shopify.lastSyncedAt)) : "Aucune"}</p>
                  <button type="button" disabled={loading} onClick={() => void syncOrders("shopify")} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#22c55e]/20 bg-[#22c55e]/[0.06] text-sm font-medium text-[#a7f3c1] transition hover:bg-[#22c55e]/[0.12] disabled:opacity-50">
                    {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Synchroniser les commandes
                  </button>
                  <button type="button" disabled={loading} onClick={() => disconnect("shopify")} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/10 text-sm text-white/75 transition hover:border-rose-400/30 hover:text-rose-200 disabled:opacity-50">
                    {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Unplug className="h-4 w-4" />} Déconnecter
                  </button>
                </div>
              ) : channelRestriction("shopify") ? (
                <p className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-3 text-xs leading-5 text-white/45">{channelRestriction("shopify")}</p>
              ) : (
                <div className="mt-5 space-y-2.5">
                  <label className="block text-xs text-white/50" htmlFor="shopify-domain">Domaine de la boutique</label>
                  <input id="shopify-domain" value={shop} onChange={(event) => setShop(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void connect("shopify"); }} placeholder="ma-boutique.myshopify.com" className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm outline-none transition placeholder:text-white/25 focus:border-[#22c55e]/45" />
                  <button type="button" disabled={loading || !shop.trim()} onClick={() => void connect("shopify")} className="landing-cta inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-[#06120a] disabled:cursor-not-allowed disabled:opacity-50">
                    {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <><PlugZap className="h-4 w-4" /> Connecter Shopify <ExternalLink className="h-3.5 w-3.5" /></>}
                  </button>
                </div>
              )
            ) : channel.id === "tiktok" ? (
              tiktokConnected ? (
                <div className="mt-5 space-y-3">
                  <p className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 text-sm text-white/75"><Check className="h-4 w-4 text-[#4ade80]" />{tiktok?.shop}</p>
                  <p className="text-xs text-white/45">Dernière synchronisation : {tiktok?.lastSyncedAt ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(tiktok.lastSyncedAt)) : "Aucune"}</p>
                  <button type="button" disabled={loading} onClick={() => void syncOrders("tiktok")} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#22c55e]/20 bg-[#22c55e]/[0.06] text-sm font-medium text-[#a7f3c1] transition hover:bg-[#22c55e]/[0.12] disabled:opacity-50">
                    {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Synchroniser les commandes
                  </button>
                  <button type="button" disabled={loading} onClick={() => disconnect("tiktok")} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/10 text-sm text-white/75 transition hover:border-rose-400/30 hover:text-rose-200 disabled:opacity-50">
                    {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Unplug className="h-4 w-4" />} Déconnecter
                  </button>
                </div>
              ) : channelRestriction("tiktok") ? (
                <p className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-3 text-xs leading-5 text-white/45">{channelRestriction("tiktok")}</p>
              ) : (
                <button type="button" disabled={loading} onClick={() => void connect("tiktok")} className="landing-cta mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-[#06120a] disabled:opacity-50">
                  {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <><PlugZap className="h-4 w-4" /> Connecter TikTok Shop <ExternalLink className="h-3.5 w-3.5" /></>}
                </button>
              )
            ) : channel.id === "walmart" ? (
              walmartConnected ? (
                <div className="mt-5 space-y-3">
                  <p className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 text-sm text-white/75"><Check className="h-4 w-4 text-[#4ade80]" />{walmart?.shop}</p>
                  <p className="text-xs text-white/45">Dernière synchronisation : {walmart?.lastSyncedAt ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(walmart.lastSyncedAt)) : "Aucune"}</p>
                  <button type="button" disabled={loading} onClick={() => void syncOrders("walmart")} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#22c55e]/20 bg-[#22c55e]/[0.06] text-sm font-medium text-[#a7f3c1] transition hover:bg-[#22c55e]/[0.12] disabled:opacity-50">
                    {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Synchroniser les commandes
                  </button>
                  <button type="button" disabled={loading} onClick={() => void disconnect("walmart")} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/10 text-sm text-white/75 transition hover:border-rose-400/30 hover:text-rose-200 disabled:opacity-50">
                    {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Unplug className="h-4 w-4" />} Déconnecter
                  </button>
                </div>
              ) : channelRestriction("walmart") ? (
                <p className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-3 text-xs leading-5 text-white/45">{channelRestriction("walmart")}</p>
              ) : (
                <button type="button" disabled={loading} onClick={() => void connect("walmart")} className="landing-cta mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-[#06120a] disabled:opacity-50">
                  {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <><PlugZap className="h-4 w-4" /> Connecter Walmart <ExternalLink className="h-3.5 w-3.5" /></>}
                </button>
              )
            ) : channel.id === "etsy" ? (
              etsyConnected ? (
                <div className="mt-5 space-y-3">
                  <p className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 text-sm text-white/75"><Check className="h-4 w-4 text-[#4ade80]" />{etsy?.shop}</p>
                  <p className="text-xs text-white/45">Dernière synchronisation : {etsy?.lastSyncedAt ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(etsy.lastSyncedAt)) : "Aucune"}</p>
                  <button type="button" disabled={loading} onClick={() => void syncOrders("etsy")} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#22c55e]/20 bg-[#22c55e]/[0.06] text-sm font-medium text-[#a7f3c1] transition hover:bg-[#22c55e]/[0.12] disabled:opacity-50">
                    {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Synchroniser les commandes
                  </button>
                  <button type="button" disabled={loading} onClick={() => void disconnect("etsy")} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/10 text-sm text-white/75 transition hover:border-rose-400/30 hover:text-rose-200 disabled:opacity-50">
                    {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Unplug className="h-4 w-4" />} Déconnecter
                  </button>
                </div>
              ) : channelRestriction("etsy") ? (
                <p className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-3 text-xs leading-5 text-white/45">{channelRestriction("etsy")}</p>
              ) : !etsyConfigured ? (
                <p className="mt-5 rounded-xl border border-amber-300/15 bg-amber-300/[0.05] px-3 py-3 text-xs leading-5 text-amber-100/70">L’application Etsy doit être configurée sur le serveur avant de connecter une boutique.</p>
              ) : (
                <button type="button" disabled={loading} onClick={() => void connect("etsy")} className="landing-cta mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-[#06120a] disabled:opacity-50">
                  {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <><PlugZap className="h-4 w-4" /> Connecter Etsy <ExternalLink className="h-3.5 w-3.5" /></>}
                </button>
              )
            ) : (
              <button type="button" disabled className="mt-5 h-10 w-full cursor-not-allowed rounded-xl border border-white/[0.07] bg-white/[0.025] text-sm text-white/35">Disponible prochainement</button>
            )}
          </article>
        ))}
      </div>
      <MerchantToast message={message} />
    </div>
  );
}
