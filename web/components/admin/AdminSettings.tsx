"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import {
  adminSettingsSchema,
  DEFAULT_ADMIN_SETTINGS,
  STORAGE_DRIVERS,
  type AdminSettingsData,
} from "@/lib/settings-schema";
import { ADMIN_MERCHANTS } from "@/lib/mock-admin";
import { loadAdminSettings, saveAdminSettings } from "@/lib/tenant-config";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const inputClass =
  "mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm outline-none focus:border-[#B45309]/60";

export function AdminSettings() {
  const t = useAppCopy();
  const [form, setForm] = useState<AdminSettingsData>(DEFAULT_ADMIN_SETTINGS);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setForm(loadAdminSettings());
  }, []);

  function save() {
    const parsed = adminSettingsSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || t.adminSettings.check);
      return;
    }
    saveAdminSettings(parsed.data);
    setForm(parsed.data);
    setError(null);
    setMessage(t.adminSettings.saved);
    window.setTimeout(() => setMessage(null), 2400);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B45309]">{t.adminSettings.kicker}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{t.adminSettings.title}</h1>
        <p className="mt-3 text-sm text-white/50">{t.adminSettings.lead}</p>
      </div>
      {error ? <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-100">{error}</p> : null}

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5">
        <h2 className="text-lg font-semibold">{t.adminSettings.plans}</h2>
        <div className="mt-4 grid gap-3">
          {form.plans.map((plan, index) => (
            <div key={plan.id} className="grid gap-2 rounded-xl border border-white/10 p-3 sm:grid-cols-4">
              <p className="self-center text-sm font-medium">{plan.name}</p>
              <label className="text-xs text-white/50">
                Prix $
                <input
                  className={inputClass}
                  type="number"
                  value={plan.price}
                  onChange={(e) => {
                    const plans = form.plans.map((item, i) => (i === index ? { ...item, price: Number(e.target.value) } : item));
                    setForm({ ...form, plans });
                  }}
                />
              </label>
              <label className="text-xs text-white/50">
                Quota commandes (0 = illimité)
                <input
                  className={inputClass}
                  type="number"
                  value={plan.orderQuota}
                  onChange={(e) => {
                    const plans = form.plans.map((item, i) => (i === index ? { ...item, orderQuota: Number(e.target.value) } : item));
                    setForm({ ...form, plans });
                  }}
                />
              </label>
              <label className="text-xs text-white/50">
                Commission %
                <input
                  className={inputClass}
                  type="number"
                  value={plan.commissionPercent}
                  onChange={(e) => {
                    const plans = form.plans.map((item, i) => (i === index ? { ...item, commissionPercent: Number(e.target.value) } : item));
                    setForm({ ...form, plans });
                  }}
                />
              </label>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5">
        <h2 className="text-lg font-semibold">SMTP</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="text-sm">
            Hôte
            <input className={inputClass} value={form.smtpHost} onChange={(e) => setForm({ ...form, smtpHost: e.target.value })} />
          </label>
          <label className="text-sm">
            Port
            <input className={inputClass} type="number" value={form.smtpPort} onChange={(e) => setForm({ ...form, smtpPort: Number(e.target.value) })} />
          </label>
          <label className="text-sm">
            Expéditeur
            <input className={inputClass} type="email" value={form.smtpFrom} onChange={(e) => setForm({ ...form, smtpFrom: e.target.value })} />
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5">
        <h2 className="text-lg font-semibold">Stockage</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            Driver
            <select className={inputClass} value={form.storageDriver} onChange={(e) => setForm({ ...form, storageDriver: e.target.value as AdminSettingsData["storageDriver"] })}>
              {STORAGE_DRIVERS.map((item) => (
                <option key={item} value={item} className="bg-[#140308]">
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Bucket S3
            <input className={inputClass} value={form.s3Bucket} onChange={(e) => setForm({ ...form, s3Bucket: e.target.value })} />
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5">
        <h2 className="text-lg font-semibold">Feature flags</h2>
        <div className="mt-4 grid gap-2">
          {(
            [
              ["tiktok", "Canal TikTok Shop"],
              ["walmart", "Canal Walmart"],
              ["studioPaywall", "Paywall Studio"],
              ["emails", "Envoi d’emails"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="accent-[#B45309]"
                checked={form.flags[key]}
                onChange={(e) => setForm({ ...form, flags: { ...form.flags, [key]: e.target.checked } })}
              />
              {label}
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5">
        <h2 className="text-lg font-semibold">Plateforme</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            Jours d’essai
            <input className={inputClass} type="number" value={form.trialDays} onChange={(e) => setForm({ ...form, trialDays: Number(e.target.value) })} />
          </label>
          <label className="text-sm">
            Email support
            <input className={inputClass} type="email" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} />
          </label>
          <label className="text-sm">
            Préfixe factures
            <input className={inputClass} value={form.invoicePrefix} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} />
          </label>
          <label className="text-sm">
            TVA plateforme %
            <input className={inputClass} type="number" value={form.platformVat} onChange={(e) => setForm({ ...form, platformVat: Number(e.target.value) })} />
          </label>
          <label className="text-sm">
            Limite API / min
            <input className={inputClass} type="number" value={form.apiRateLimit} onChange={(e) => setForm({ ...form, apiRateLimit: Number(e.target.value) })} />
          </label>
          <label className="text-sm">
            Rétention logs (j)
            <input className={inputClass} type="number" value={form.logRetentionDays} onChange={(e) => setForm({ ...form, logRetentionDays: Number(e.target.value) })} />
          </label>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" className="accent-[#B45309]" checked={form.maintenanceMode} onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })} />
          Mode maintenance
        </label>
        <label className="mt-4 block text-sm">
          Allowlist IP
          <textarea className={`${inputClass} h-20 py-2`} value={form.ipAllowlist} onChange={(e) => setForm({ ...form, ipAllowlist: e.target.value })} />
        </label>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5">
        <h2 className="text-lg font-semibold">Flags par marchand</h2>
        <div className="mt-4 space-y-3">
          {form.merchantFlags.map((row, index) => {
            const merchant = ADMIN_MERCHANTS.find((item) => item.id === row.merchantId);
            return (
              <div key={row.merchantId} className="rounded-xl border border-white/10 p-3">
                <p className="text-sm font-medium">{merchant?.name ?? row.merchantId}</p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs">
                  {(["tiktok", "walmart", "studioPaywall", "emails"] as const).map((key) => (
                    <label key={key} className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        className="accent-[#B45309]"
                        checked={row[key]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            merchantFlags: form.merchantFlags.map((item, i) => (i === index ? { ...item, [key]: e.target.checked } : item)),
                          })
                        }
                      />
                      {key}
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <button type="button" onClick={save} className="h-12 rounded-xl bg-[#B45309] px-8 text-sm font-semibold text-white">
        Enregistrer
      </button>
      <AnimatePresence>
        {message ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed bottom-6 right-6 rounded-xl border border-amber-500/20 bg-[#1a1005]/90 px-4 py-3 text-sm"
          >
            {message}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
