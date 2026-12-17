"use client";

import { useEffect, useState } from "react";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { DEFAULT_ADMIN_SETTINGS, type AdminSettingsData } from "@/lib/settings-schema";
import { getAdminSettingsAction, saveAdminSettingsAction } from "@/lib/admin-actions";

const inputClass = "mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm outline-none focus:border-[#22c55e]/50";

export function AdminSettings() {
  const t = useAppCopy();
  const [form, setForm] = useState<AdminSettingsData>(DEFAULT_ADMIN_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getAdminSettingsAction().then((result) => {
      if (!active) return;
      if (result.data) setForm(result.data);
      else setError(result.error ?? t.adminSettings.loadFailed);
      setLoading(false);
    });
    return () => { active = false; };
  }, [t.adminSettings.loadFailed]);

  async function save() {
    setSaving(true);
    setError(null);
    setMessage(null);
    const result = await saveAdminSettingsAction(form);
    setSaving(false);
    if (result.error || !result.data) { setError(result.error ?? t.adminSettings.check); return; }
    setForm(result.data);
    setMessage(t.adminSettings.saved);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#20a464]">{t.adminSettings.kicker}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{t.adminSettings.title}</h1>
        <p className="mt-3 text-sm text-white/50">{t.adminSettings.lead}</p>
      </div>
      {error ? <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-100">{error}</p> : null}
      {message ? <p role="status" className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-2 text-sm text-emerald-100">{message}</p> : null}

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5">
        <h2 className="text-lg font-semibold">{t.adminSettings.quotas}</h2>
        <p className="mt-1 text-sm text-white/50">{t.adminSettings.quotasLead}</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {form.plans.map((plan, index) => (
            <label key={plan.id} className="rounded-xl border border-white/10 p-3 text-sm capitalize">
              {plan.id}
              <input className={inputClass} type="number" min={plan.id === "scale" ? 0 : 1} max={100000} value={plan.orderQuota} disabled={loading} onChange={(event) => {
                const plans = form.plans.map((item, i) => i === index ? { ...item, orderQuota: Number(event.target.value) } : item);
                setForm({ ...form, plans });
              }} />
              <span className="mt-1 block text-xs text-white/40">{plan.id === "scale" && plan.orderQuota === 0 ? t.adminSettings.unlimited : t.adminSettings.ordersPerMonth}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5">
        <h2 className="text-lg font-semibold">{t.adminSettings.operations}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="text-sm">{t.adminSettings.supportEmail}<input className={inputClass} type="email" value={form.supportEmail} disabled={loading} onChange={(event) => setForm({ ...form, supportEmail: event.target.value })} /></label>
          <label className="flex items-center gap-3 rounded-xl border border-white/10 px-4 py-3 text-sm"><input type="checkbox" className="accent-[#20a464]" checked={form.maintenanceMode} disabled={loading} onChange={(event) => setForm({ ...form, maintenanceMode: event.target.checked })} />{t.adminSettings.maintenance}</label>
        </div>
        <p className="mt-3 text-xs text-white/40">{t.adminSettings.maintenanceLead}</p>
      </section>

      <button type="button" onClick={() => void save()} disabled={loading || saving} className="h-12 rounded-xl bg-[#16834c] px-8 text-sm font-semibold text-white disabled:opacity-50">{saving ? t.adminSettings.saving : t.adminSettings.save}</button>
    </div>
  );
}
