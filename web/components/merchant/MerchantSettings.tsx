"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { MERCHANT_PROFILE } from "@/lib/mock-merchant";
import {
  CURRENCIES,
  DEFAULT_MERCHANT_SETTINGS,
  FILE_FORMATS,
  LOCALES,
  TIMEZONES,
  WIDGET_POSITIONS,
  merchantSettingsSchema,
  passwordChangeSchema,
  type MerchantSettingsData,
} from "@/lib/settings-schema";
import { loadMerchantSettings, saveMerchantSettings, widgetSnippet } from "@/lib/tenant-config";
import { Copy } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { MerchantAdvancedSettings } from "./MerchantAdvancedSettings";
import { MerchantToast, useMerchantToast } from "./MerchantToast";

const inputClass =
  "mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm outline-none focus:border-[#E11D48]/50";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      {label}
      {children}
    </label>
  );
}

export function MerchantSettings() {
  const t = useAppCopy();
  const { message, toast } = useMerchantToast();
  const [form, setForm] = useState<MerchantSettingsData>(DEFAULT_MERCHANT_SETTINGS);
  const [error, setError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    setForm(loadMerchantSettings());
  }, []);

  function patch<K extends keyof MerchantSettingsData>(key: K, value: MerchantSettingsData[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function saveProfile() {
    const parsed = merchantSettingsSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Vérifiez les paramètres.");
      return;
    }
    saveMerchantSettings(parsed.data);
    setForm(parsed.data);
    setError(null);
    toast("Paramètres enregistrés");
  }

  function savePassword() {
    const parsed = passwordChangeSchema.safeParse({ currentPassword, newPassword, confirmPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Mot de passe invalide.");
      return;
    }
    if (parsed.data.currentPassword !== "Client123!") {
      setError("Mot de passe actuel incorrect.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError(null);
    toast("Mot de passe mis à jour");
  }

  async function copy(value: string, ok: string) {
    await navigator.clipboard.writeText(value);
    toast(ok);
  }

  function onLogo(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Le logo doit être une image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === "string") patch("logoDataUrl", result);
    };
    reader.readAsDataURL(file);
  }

  function toggleFormat(id: (typeof FILE_FORMATS)[number]) {
    const next = form.allowedFormats.includes(id)
      ? form.allowedFormats.filter((item) => item !== id)
      : [...form.allowedFormats, id];
    patch("allowedFormats", next.length ? next : form.allowedFormats);
  }

  const snippet = widgetSnippet(form, MERCHANT_PROFILE.tenantId, MERCHANT_PROFILE.widgetApiKey);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E11D48]">{t.merchantSettings.kicker}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{t.merchantSettings.title}</h1>
      </div>
      {error ? <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-100">{error}</p> : null}

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">{t.merchantSettings.shop}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label={t.merchantSettings.shopName}>
            <input className={inputClass} value={form.shopName} onChange={(e) => patch("shopName", e.target.value)} />
          </Field>
          <Field label={t.merchantSettings.brandColor}>
            <input className={`${inputClass} h-11`} type="color" value={form.brandColor} onChange={(e) => patch("brandColor", e.target.value)} />
          </Field>
          <Field label={t.merchantSettings.logo}>
            <input className={inputClass} type="file" accept="image/*" onChange={(e) => onLogo(e.target.files?.[0])} />
          </Field>
          {form.logoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.logoDataUrl} alt="Logo boutique" className="h-16 w-16 rounded-xl border border-white/10 object-cover" />
          ) : (
            <p className="self-end text-sm text-white/40">{t.merchantSettings.noLogo}</p>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">{t.merchantSettings.password}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label={t.merchantSettings.current}>
            <input className={inputClass} type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          </Field>
          <Field label={t.merchantSettings.next}>
            <input className={inputClass} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </Field>
          <Field label={t.merchantSettings.confirm}>
            <input className={inputClass} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </Field>
        </div>
        <button type="button" onClick={savePassword} className="mt-4 h-10 rounded-xl border border-white/10 px-4 text-sm hover:bg-white/10">
          Mettre à jour le mot de passe
        </button>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">{t.merchantSettings.billing}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label={t.merchantSettings.address}>
            <input className={inputClass} value={form.address} onChange={(e) => patch("address", e.target.value)} />
          </Field>
          <Field label={t.merchantSettings.city}>
            <input className={inputClass} value={form.city} onChange={(e) => patch("city", e.target.value)} />
          </Field>
          <Field label={t.merchantSettings.zip}>
            <input className={inputClass} value={form.postalCode} onChange={(e) => patch("postalCode", e.target.value)} />
          </Field>
          <Field label={t.merchantSettings.country}>
            <input className={inputClass} value={form.country} onChange={(e) => patch("country", e.target.value)} />
          </Field>
          <Field label={t.merchantSettings.tax}>
            <input className={inputClass} value={form.vat} onChange={(e) => patch("vat", e.target.value)} />
          </Field>
          <Field label={t.merchantSettings.notifyEmail}>
            <input className={inputClass} type="email" value={form.notifyEmail} onChange={(e) => patch("notifyEmail", e.target.value)} />
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">{t.merchantSettings.regional}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label={t.merchantSettings.currency}>
            <select className={inputClass} value={form.currency} onChange={(e) => patch("currency", e.target.value as MerchantSettingsData["currency"])}>
              {CURRENCIES.map((item) => (
                <option key={item} value={item} className="bg-[#140308]">
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.merchantSettings.language}>
            <select className={inputClass} value={form.locale} onChange={(e) => patch("locale", e.target.value as MerchantSettingsData["locale"])}>
              {LOCALES.map((item) => (
                <option key={item} value={item} className="bg-[#140308]">
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.merchantSettings.timezone}>
            <select className={inputClass} value={form.timezone} onChange={(e) => patch("timezone", e.target.value as MerchantSettingsData["timezone"])}>
              {TIMEZONES.map((item) => (
                <option key={item} value={item} className="bg-[#140308]">
                  {item}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">{t.merchantSettings.widget}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label={t.merchantSettings.widgetColor}>
            <input className={inputClass} type="color" value={form.widgetColor} onChange={(e) => patch("widgetColor", e.target.value)} />
          </Field>
          <Field label={t.merchantSettings.position}>
            <select className={inputClass} value={form.widgetPosition} onChange={(e) => patch("widgetPosition", e.target.value as MerchantSettingsData["widgetPosition"])}>
              {WIDGET_POSITIONS.map((item) => (
                <option key={item} value={item} className="bg-[#140308]">
                  {item}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">{t.merchantSettings.printZone}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <Field label={t.merchantSettings.width}>
            <input className={inputClass} type="number" value={form.printWidth} onChange={(e) => patch("printWidth", Number(e.target.value))} />
          </Field>
          <Field label={t.merchantSettings.height}>
            <input className={inputClass} type="number" value={form.printHeight} onChange={(e) => patch("printHeight", Number(e.target.value))} />
          </Field>
          <Field label={t.merchantSettings.dpi}>
            <input className={inputClass} type="number" value={form.dpi} onChange={(e) => patch("dpi", Number(e.target.value))} />
          </Field>
          <Field label={t.merchantSettings.maxMb}>
            <input className={inputClass} type="number" step="0.5" value={form.maxFileMb} onChange={(e) => patch("maxFileMb", Number(e.target.value))} />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap gap-3">
          {FILE_FORMATS.map((format) => (
            <label key={format} className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-[#E11D48]" checked={form.allowedFormats.includes(format)} onChange={() => toggleFormat(format)} />
              {format.toUpperCase()}
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">{t.merchantSettings.notifications}</h2>
        <div className="mt-4 space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="accent-[#E11D48]" checked={form.notifyOrders} onChange={(e) => patch("notifyOrders", e.target.checked)} />
            Email à chaque commande
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="accent-[#E11D48]" checked={form.notifyQuota} onChange={(e) => patch("notifyQuota", e.target.checked)} />
            Alerte quota
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">{t.merchantSettings.mapping}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Product ID">
            <input className={inputClass} value={form.shopifyProductId} onChange={(e) => patch("shopifyProductId", e.target.value)} />
          </Field>
          <Field label="SKU">
            <input className={inputClass} value={form.sku} onChange={(e) => patch("sku", e.target.value)} />
          </Field>
          <Field label="Variant ID">
            <input className={inputClass} value={form.shopifyVariantId} onChange={(e) => patch("shopifyVariantId", e.target.value)} />
          </Field>
        </div>
      </section>

      <MerchantAdvancedSettings form={form} patch={patch} onFileError={setError} />

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">{t.merchantSettings.apiKey}</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <code className="flex-1 truncate rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm text-white/80">
            {MERCHANT_PROFILE.widgetApiKey}
          </code>
          <button
            type="button"
            onClick={() => void copy(MERCHANT_PROFILE.widgetApiKey, "Clé copiée")}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-4 text-sm font-semibold"
          >
            <Copy className="h-4 w-4" />
            Copier
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">{t.merchantSettings.currentPlan}</h2>
        <p className="mt-3 text-2xl font-semibold">{MERCHANT_PROFILE.plan}</p>
        <p className="mt-1 text-sm text-white/50">
          {MERCHANT_PROFILE.ordersThisMonth}/{MERCHANT_PROFILE.ordersQuota} commandes ce mois · alerte à {form.quotaAlertPercent}%
        </p>
        <a href="/pricing" className="mt-4 inline-flex h-10 items-center rounded-xl border border-white/10 px-4 text-sm hover:bg-white/10">
          Changer de plan
        </a>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5 backdrop-blur-xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold">{t.merchantSettings.snippet}</h2>
          <button type="button" onClick={() => void copy(snippet, "Snippet copié")} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 px-3 text-sm">
            <Copy className="h-4 w-4" />
            Copier
          </button>
        </div>
        <pre className="mt-4 overflow-x-auto rounded-xl border border-white/10 bg-black/40 p-4 text-xs text-white/75">{snippet}</pre>
      </section>

      <button type="button" onClick={saveProfile} className="h-12 w-full rounded-xl bg-[#E11D48] text-sm font-semibold shadow-[0_0_24px_rgba(225,29,72,0.35)] sm:w-auto sm:px-8">
        Enregistrer les paramètres
      </button>
      <MerchantToast message={message} />
    </div>
  );
}
