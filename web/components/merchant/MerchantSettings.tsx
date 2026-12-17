"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { getMerchantAccountSummaryAction } from "@/lib/account-actions";
import { createApiKeyAction, listApiKeysAction, revokeApiKeyAction, type ApiKeyRecord } from "@/lib/api-key-actions";
import { getMerchantDashboardSummaryAction } from "@/lib/order-actions";
import { DEFAULT_MERCHANT_SETTINGS, FILE_FORMATS, WIDGET_POSITIONS, merchantSettingsSchema, type MerchantSettingsData } from "@/lib/settings-schema";
import { widgetSnippet } from "@/lib/tenant-config";
import { getTenantConfigAction, saveTenantConfigAction } from "@/lib/tenant-config-actions";
import { BellRing, Check, Copy, KeyRound, Palette, Printer, Save, Store, Webhook } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { MerchantToast, useMerchantToast } from "./MerchantToast";
import { StripeCheckout } from "@/components/checkout/StripeCheckout";
import Link from "next/link";
import { useLandingLocale } from "@/components/landing/LandingLocale";

const inputClass = "mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm outline-none transition placeholder:text-white/25 focus:border-[#22c55e]/50 focus:ring-2 focus:ring-[#22c55e]/10";
const cardClass = "rounded-2xl border border-white/[0.08] bg-[#101411] p-5 shadow-[0_12px_36px_rgba(0,0,0,.14)] sm:p-6";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-[13px] font-medium text-white/70">{label}{children}</label>;
}

function SectionTitle({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return <div className="mb-5 flex items-start gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#22c55e]/10 text-[#4ade80]">{icon}</span><div><h2 className="text-[15px] font-semibold text-white">{title}</h2><p className="mt-1 text-xs leading-relaxed text-white/40">{body}</p></div></div>;
}

export function MerchantSettings({ tenantId }: { tenantId: string }) {
  const t = useAppCopy();
  const { locale } = useLandingLocale();
  const { message, toast } = useMerchantToast();
  const [form, setForm] = useState<MerchantSettingsData>(DEFAULT_MERCHANT_SETTINGS);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>([]);
  const [revealedApiKey, setRevealedApiKey] = useState<string | null>(null);
  const [keyBusy, setKeyBusy] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [plan, setPlan] = useState("");
  const [ordersThisMonth, setOrdersThisMonth] = useState(0);
  const [ordersQuota, setOrdersQuota] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void getTenantConfigAction<MerchantSettingsData>("merchant_settings").then((result) => {
      if (!active) return;
      if (result.error) setError(result.error);
      if (result.data) {
        const parsed = merchantSettingsSchema.safeParse(result.data);
        if (parsed.success) setForm(parsed.data);
        else setError(t.merchantSettings.validationError);
      } else if (!result.error) {
        setForm(DEFAULT_MERCHANT_SETTINGS);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [t.merchantSettings.validationError]);

  useEffect(() => {
    let active = true;
    void Promise.all([listApiKeysAction(), getMerchantAccountSummaryAction(), getMerchantDashboardSummaryAction()]).then(([keysResult, accountResult, usageResult]) => {
      if (!active) return;
      if (keysResult.data) setApiKeys(keysResult.data);
      if (keysResult.error) setError(keysResult.error);
      if (accountResult.data) {
        setAccountName(accountResult.data.name);
        setPlan(accountResult.data.plan);
        setOrdersQuota(accountResult.data.monthly_order_quota);
      }
      if (usageResult.data) {
        setOrdersThisMonth(usageResult.data.ordersThisMonth);
        setOrdersQuota(usageResult.data.ordersQuota);
      }
    });
    return () => { active = false; };
  }, []);

  async function refreshApiKeys() {
    const result = await listApiKeysAction();
    if (result.data) setApiKeys(result.data);
    if (result.error) setError(result.error);
  }

  async function createWidgetKey() {
    setKeyBusy(true);
    const result = await createApiKeyAction("Widget");
    setKeyBusy(false);
    if (result.error || !result.data) {
      setError(result.error || "Impossible de créer une clé API.");
      return;
    }
    setRevealedApiKey(result.data.key);
    setError(null);
    toast("Clé créée. Copiez-la maintenant : elle ne sera plus affichée après avoir quitté cette page.");
    await refreshApiKeys();
  }

  async function revokeWidgetKey(id: string) {
    setKeyBusy(true);
    const result = await revokeApiKeyAction(id);
    setKeyBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setApiKeys((current) => current.map((key) => key.id === id ? { ...key, revoked_at: new Date().toISOString() } : key));
    setRevealedApiKey(null);
    toast("Clé API révoquée");
  }

  function patch<K extends keyof MerchantSettingsData>(key: K, value: MerchantSettingsData[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }

  async function saveProfile() {
    const parsed = merchantSettingsSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || t.merchantSettings.validationError);
      setSaved(false);
      return;
    }
    setSaving(true);
    const result = await saveTenantConfigAction("merchant_settings", parsed.data);
    setSaving(false);
    if (result.error) {
      setError(result.error);
      setSaved(false);
      return;
    }
    setForm(parsed.data);
    setError(null);
    setSaved(true);
    toast(t.merchantSettings.saved);
  }

  async function copy(value: string) {
    await navigator.clipboard.writeText(value);
    toast(t.merchantSettings.copied);
  }

  function onLogo(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError(t.merchantSettings.logoError);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") patch("logoDataUrl", reader.result);
    };
    reader.readAsDataURL(file);
  }

  function toggleFormat(id: (typeof FILE_FORMATS)[number]) {
    const next = form.allowedFormats.includes(id)
      ? form.allowedFormats.filter((item) => item !== id)
      : [...form.allowedFormats, id];
    patch("allowedFormats", next.length ? next : form.allowedFormats);
  }

  function toggleSide(key: "printFront" | "printBack" | "printSleeve") {
    patch(key, !form[key]);
  }

  const snippet = widgetSnippet(form, tenantId, revealedApiKey ?? "VOTRE_CLE_WIDGET");
  const quotaPercent = ordersQuota ? Math.min(100, Math.round((ordersThisMonth / ordersQuota) * 100)) : 0;

  return (
    <div className="mx-auto max-w-[1180px] space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#4ade80]">{t.merchantSettings.kicker}</p><h1 className="mt-1.5 text-3xl font-semibold tracking-tight">{t.merchantSettings.title}</h1><p className="mt-1.5 max-w-xl text-sm text-white/45">{t.merchantSettings.subtitle}</p></div>
        <button type="button" onClick={() => void saveProfile()} disabled={saving || loading} className="landing-cta inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-[#06120a] disabled:opacity-50"><Save size={16} />{saving ? "Enregistrement…" : t.merchantSettings.save}</button>
      </div>

      {error ? <p role="alert" className="rounded-xl border border-red-400/25 bg-red-500/[0.08] px-4 py-3 text-sm text-red-200">{error}</p> : null}
      {saved ? <p className="flex items-center gap-2 rounded-xl border border-[#22c55e]/20 bg-[#22c55e]/[0.07] px-4 py-3 text-sm text-[#86efac]"><Check size={16} />{t.merchantSettings.saved}</p> : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <section className={cardClass}>
          <SectionTitle icon={<Store size={17} />} title={t.merchantSettings.shop} body={t.merchantSettings.storeBody} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label={t.merchantSettings.shopName}><input className={inputClass} value={form.shopName} onChange={(e) => patch("shopName", e.target.value)} /></Field></div>
            <Field label={t.merchantSettings.brandColor}><div className="mt-1.5 flex h-11 items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-3"><input className="h-7 w-9 cursor-pointer rounded-md border-0 bg-transparent p-0" type="color" value={form.brandColor} onChange={(e) => patch("brandColor", e.target.value)} /><span className="text-xs text-white/45">{form.brandColor}</span></div></Field>
            <Field label={t.merchantSettings.logo}><input className={`${inputClass} file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-2 file:py-1 file:text-xs`} type="file" accept="image/*" onChange={(e) => onLogo(e.target.files?.[0])} /></Field>
            {form.logoDataUrl ? <div className="flex items-center gap-3 sm:col-span-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={form.logoDataUrl} alt={t.merchantSettings.logo} className="h-12 w-12 rounded-xl border border-white/10 bg-white/5 object-contain p-1" /><button type="button" onClick={() => patch("logoDataUrl", null)} className="text-xs text-white/45 hover:text-white">{t.merchantSettings.removeLogo}</button></div> : null}
          </div>
        </section>

        <section className={cardClass}>
          <SectionTitle icon={<Palette size={17} />} title={t.merchantSettings.widget} body={t.merchantSettings.widgetBody} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.merchantSettings.widgetColor}><div className="mt-1.5 flex h-11 items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-3"><input className="h-7 w-9 cursor-pointer rounded-md border-0 bg-transparent p-0" type="color" value={form.widgetColor} onChange={(e) => patch("widgetColor", e.target.value)} /><span className="text-xs text-white/45">{form.widgetColor}</span></div></Field>
            <Field label={t.merchantSettings.position}><select className={inputClass} value={form.widgetPosition} onChange={(e) => patch("widgetPosition", e.target.value as MerchantSettingsData["widgetPosition"])}>{WIDGET_POSITIONS.map((item) => <option key={item} value={item} className="bg-[#101411]">{t.merchantSettings.positions[item]}</option>)}</select></Field>
          </div>
        </section>

        <section className={cardClass}>
          <SectionTitle icon={<Printer size={17} />} title={t.merchantSettings.printZone} body={t.merchantSettings.productionBody} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.merchantSettings.width}><input className={inputClass} type="number" min={1} max={100} value={form.printWidth} onChange={(e) => patch("printWidth", Number(e.target.value))} /></Field>
            <Field label={t.merchantSettings.height}><input className={inputClass} type="number" min={1} max={100} value={form.printHeight} onChange={(e) => patch("printHeight", Number(e.target.value))} /></Field>
            <Field label={t.merchantSettings.dpi}><input className={inputClass} type="number" min={72} max={600} value={form.dpi} onChange={(e) => patch("dpi", Number(e.target.value))} /></Field>
            <Field label={t.merchantSettings.maxMb}><input className={inputClass} type="number" min={0.5} max={25} step="0.5" value={form.maxFileMb} onChange={(e) => patch("maxFileMb", Number(e.target.value))} /></Field>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div><p className="mb-2 text-xs font-medium text-white/55">{t.merchantSettings.outputFormats}</p><div className="flex flex-wrap gap-2">{FILE_FORMATS.map((format) => <label key={format} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs transition ${form.allowedFormats.includes(format) ? "border-[#22c55e]/30 bg-[#22c55e]/[0.08] text-[#a7f3c1]" : "border-white/10 text-white/45"}`}><input type="checkbox" className="accent-[#22c55e]" checked={form.allowedFormats.includes(format)} onChange={() => toggleFormat(format)} />{format.toUpperCase()}</label>)}</div></div>
            <div><p className="mb-2 text-xs font-medium text-white/55">{t.merchantSettings.printSides}</p><div className="flex flex-wrap gap-2">{([["printFront", t.merchantSettings.front], ["printBack", t.merchantSettings.back], ["printSleeve", t.merchantSettings.sleeve]] as const).map(([key, label]) => <label key={key} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs transition ${form[key] ? "border-[#22c55e]/30 bg-[#22c55e]/[0.08] text-[#a7f3c1]" : "border-white/10 text-white/45"}`}><input type="checkbox" className="accent-[#22c55e]" checked={form[key]} onChange={() => toggleSide(key)} />{label}</label>)}</div></div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label={t.merchantSettings.bleed}><input className={inputClass} type="number" min={0} max={20} value={form.bleedMm} onChange={(e) => patch("bleedMm", Number(e.target.value))} /></Field>
            <Field label={t.merchantSettings.safety}><input className={inputClass} type="number" min={0} max={20} value={form.safetyMm} onChange={(e) => patch("safetyMm", Number(e.target.value))} /></Field>
            <Field label={t.merchantSettings.fileNamePattern}><input className={inputClass} value={form.fileNamePattern} onChange={(e) => patch("fileNamePattern", e.target.value)} /></Field>
            <Field label={t.merchantSettings.retention}><select className={inputClass} value={form.retentionDays} onChange={(e) => patch("retentionDays", Number(e.target.value) as MerchantSettingsData["retentionDays"])}>{[7, 30, 90].map((days) => <option key={days} value={days} className="bg-[#101411]">{t.merchantSettings.days(days)}</option>)}</select></Field>
          </div>
        </section>

        <section className={cardClass}>
          <SectionTitle icon={<Webhook size={17} />} title={t.merchantSettings.mapping} body={t.merchantSettings.connectionBody} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.merchantSettings.productId}><input className={inputClass} value={form.shopifyProductId} onChange={(e) => patch("shopifyProductId", e.target.value)} /></Field>
            <Field label={t.merchantSettings.variantId}><input className={inputClass} value={form.shopifyVariantId} onChange={(e) => patch("shopifyVariantId", e.target.value)} /></Field>
            <Field label="SKU"><input className={inputClass} value={form.sku} onChange={(e) => patch("sku", e.target.value)} /></Field>
            <Field label={t.merchantSettings.notifyEmail}><input className={inputClass} type="email" value={form.notifyEmail} onChange={(e) => patch("notifyEmail", e.target.value)} /></Field>
            <div className="sm:col-span-2"><Field label={t.merchantSettings.allowedDomains}><textarea className={`${inputClass} h-20 py-2`} value={form.allowedDomains} onChange={(e) => patch("allowedDomains", e.target.value)} /></Field></div>
            <div className="sm:col-span-2"><Field label={t.merchantSettings.webhook}><input className={inputClass} type="url" value={form.webhookUrl} onChange={(e) => patch("webhookUrl", e.target.value)} placeholder="https://" /></Field></div>
          </div>
        </section>

        <section className={cardClass}>
          <SectionTitle icon={<BellRing size={17} />} title={t.merchantSettings.notifications} body={t.merchantSettings.notificationsBody} />
          <div className="space-y-3">
            <label className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-black/15 px-4 py-3 text-sm"><span>{t.merchantSettings.notifyOrders}</span><input type="checkbox" className="h-4 w-4 accent-[#22c55e]" checked={form.notifyOrders} onChange={(e) => patch("notifyOrders", e.target.checked)} /></label>
            <label className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-black/15 px-4 py-3 text-sm"><span>{t.merchantSettings.notifyQuota}</span><input type="checkbox" className="h-4 w-4 accent-[#22c55e]" checked={form.notifyQuota} onChange={(e) => patch("notifyQuota", e.target.checked)} /></label>
            <Field label={t.merchantSettings.quotaThreshold}><input className={inputClass} type="number" min={1} max={100} value={form.quotaAlertPercent} onChange={(e) => patch("quotaAlertPercent", Number(e.target.value))} /></Field>
          </div>
        </section>

        <section className={`${cardClass} xl:col-span-2`}>
          <SectionTitle icon={<KeyRound size={17} />} title={t.merchantSettings.apiKey} body={t.merchantSettings.embedBody} />
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="min-w-0">
              <div className="mb-2 flex items-center justify-between gap-2"><p className="text-xs font-medium text-white/55">{t.merchantSettings.apiKey}</p><button type="button" disabled={keyBusy} onClick={() => void createWidgetKey()} className="text-xs font-medium text-[#86efac] hover:text-white disabled:opacity-50">{keyBusy ? "Création…" : "Générer une clé"}</button></div>
              {revealedApiKey ? <div className="flex gap-2"><code className="min-w-0 flex-1 break-all rounded-xl border border-[#22c55e]/20 bg-[#22c55e]/[0.05] px-3 py-3 text-xs text-[#b9f5cc]">{revealedApiKey}</code><button type="button" onClick={() => void copy(revealedApiKey)} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 text-white/65 transition hover:border-[#22c55e]/25 hover:text-[#86efac]" aria-label={t.merchantSettings.copyKey}><Copy size={15} /></button></div> : <p className="rounded-xl border border-white/10 bg-black/25 px-3 py-3 text-xs text-white/45">{apiKeys.some((key) => !key.revoked_at) ? `${apiKeys.find((key) => !key.revoked_at)?.prefix}•••••••• · clé masquée, créez-en une pour la copier` : "Aucune clé active"}</p>}
              <ul className="mt-3 space-y-2">{apiKeys.filter((key) => key.revoked_at).map((key) => <li key={key.id} className="flex items-center justify-between gap-2 text-[10px] text-white/35"><span>{key.name} · {key.prefix}… · révoquée</span></li>)}</ul>
            </div>
            <div className="min-w-0"><div className="mb-2 flex items-center justify-between gap-2"><p className="text-xs font-medium text-white/55">{t.merchantSettings.snippet}</p><button type="button" disabled={!revealedApiKey} onClick={() => void copy(snippet)} className="inline-flex items-center gap-1.5 text-xs text-[#86efac] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"><Copy size={13} />{t.merchantSettings.copySnippet}</button></div><pre className="max-h-28 overflow-auto rounded-xl border border-white/10 bg-black/25 p-3 text-[10px] leading-relaxed text-white/55">{snippet}</pre></div>
              <ul className="space-y-2">{apiKeys.filter((key) => !key.revoked_at).map((key) => <li key={key.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] px-3 py-2 text-[10px] text-white/50"><span className="truncate">{key.name} · {key.prefix}…{key.last_used_at ? ` · utilisée ${new Date(key.last_used_at).toLocaleDateString()}` : " · jamais utilisée"}</span><button type="button" disabled={keyBusy} onClick={() => void revokeWidgetKey(key.id)} className="shrink-0 text-rose-200/70 hover:text-rose-100 disabled:opacity-40">Révoquer</button></li>)}</ul>
          </div>
        </section>

        <section className={`${cardClass} relative overflow-hidden xl:col-span-2`}>
          <div aria-hidden className="absolute -right-10 -top-16 h-48 w-48 rounded-full border-[28px] border-[#22c55e]/[0.06]" />
          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div><p className="text-xs font-medium text-white/45">{t.merchantSettings.currentPlan}</p><h2 className="mt-1 text-2xl font-semibold">{plan || "—"}</h2><p className="mt-1 text-xs text-white/40">{ordersQuota ? t.merchantSettings.ordersUsed(ordersThisMonth, ordersQuota) : `${ordersThisMonth} ${t.merchantDash.ordersMonth}`}</p>{ordersQuota ? <div className="mt-3 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-white/[0.08]"><div className="h-full rounded-full bg-[#4ade80]" style={{ width: `${quotaPercent}%` }} /></div> : null}<p className="mt-2 truncate text-[11px] text-white/30">{accountName}</p></div>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/pricing" className="inline-flex h-10 items-center justify-center rounded-xl border border-[#22c55e]/25 bg-[#22c55e]/[0.08] px-4 text-sm font-medium text-[#a7f3c1]">{t.merchantSettings.changePlan}</Link>
              <StripeCheckout portal />
            </div>
          </div>
        </section>
      </div>

      <div className="flex justify-end"><button type="button" onClick={saveProfile} className="landing-cta inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-[#06120a]"><Save size={16} />{t.merchantSettings.save}</button></div>
      <MerchantToast message={message} />
    </div>
  );
}
