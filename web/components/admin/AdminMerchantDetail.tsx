"use client";

import { useState } from "react";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { Badge } from "@/components/ui/badge";
import { updateAdminTenantStatusAction, type AdminTenantDetailData, type AdminTenantStatus } from "@/lib/admin-actions";
import Link from "next/link";
import { AdminToast, useAdminToast } from "./AdminToast";

export function AdminMerchantDetail({ tenant }: { tenant: AdminTenantDetailData }) {
  const t = useAppCopy();
  const [status, setStatus] = useState<AdminTenantStatus>(tenant.status);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { message, toast } = useAdminToast();

  async function toggleStatus() {
    const next: AdminTenantStatus = status === "suspended" ? "active" : "suspended";
    setSaving(true);
    const result = await updateAdminTenantStatusAction(tenant.id, next);
    setSaving(false);
    if (result.error) { setError(result.error); return; }
    setStatus(next);
    setError(null);
    toast(t.adminMerchants.toastStatus);
  }

  const createdAt = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(tenant.created_at));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/merchants" className="text-xs text-amber-200/70 hover:text-amber-100">← {t.adminNav.merchants}</Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#B45309]">{t.adminNav.merchantFile}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{tenant.name}</h1>
        <p className="mt-1 text-sm text-white/50">{tenant.slug}</p>
      </div>
      {error ? <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-sm text-red-100">{error}</p> : null}

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 backdrop-blur-xl">
        <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-lg font-semibold">{t.adminMerchantDetail.profile}</h2><p className="mt-1 text-sm text-white/50">{tenant.owner_email ?? tenant.users[0]?.email ?? "—"}</p></div><Badge>{t.merchantStatus[status]}</Badge></div>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="text-xs uppercase tracking-wide text-white/45">{t.adminDash.signed}</dt><dd className="mt-1 text-sm">{createdAt}</dd></div>
          <div><dt className="text-xs uppercase tracking-wide text-white/45">{t.adminDash.plan}</dt><dd className="mt-1 text-sm capitalize">{tenant.plan}</dd></div>
          <div><dt className="text-xs uppercase tracking-wide text-white/45">{t.adminMerchants.orders}</dt><dd className="mt-1 text-sm">{tenant.orders_processed.toLocaleString()}</dd></div>
          <div><dt className="text-xs uppercase tracking-wide text-white/45">{t.adminMerchantDetail.quota}</dt><dd className="mt-1 text-sm">{tenant.monthly_order_quota?.toLocaleString() ?? "—"}</dd></div>
        </dl>
        <button type="button" disabled={saving} onClick={() => void toggleStatus()} className="mt-5 h-10 rounded-xl border border-[#B45309]/40 px-4 text-sm text-amber-100 disabled:opacity-50">{saving ? t.adminMerchants.updating : status === "suspended" ? t.adminMerchants.reactivate : t.adminMerchants.suspend}</button>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 backdrop-blur-xl">
          <h2 className="text-lg font-semibold">{t.adminMerchantDetail.users}</h2>
          <ul className="mt-4 space-y-2">{tenant.users.map((user) => <li key={user.email} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 px-3 py-3 text-sm"><span>{user.email}</span><span className="rounded-full bg-white/[0.06] px-2 py-1 text-xs capitalize text-white/55">{user.role}</span></li>)}{tenant.users.length === 0 ? <li className="text-sm text-white/45">—</li> : null}</ul>
        </section>
        <section className="rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 backdrop-blur-xl">
          <h2 className="text-lg font-semibold">{t.adminMerchantDetail.channels}</h2>
          <ul className="mt-4 space-y-2">{tenant.channels.map((channel) => <li key={channel.channel} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 px-3 py-3 text-sm"><span className="capitalize">{channel.channel}</span><span className={channel.status === "connected" ? "text-emerald-300" : "text-white/45"}>{channel.status === "connected" ? t.adminMerchantDetail.connected : t.adminMerchantDetail.disconnected}</span></li>)}{tenant.channels.length === 0 ? <li className="text-sm text-white/45">{t.adminMerchantDetail.noChannels}</li> : null}</ul>
        </section>
      </div>
      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 text-sm text-white/55 backdrop-blur-xl"><h2 className="text-base font-semibold text-white">{t.adminMerchantDetail.billing}</h2><p className="mt-2">{t.adminMerchantDetail.billingUnavailable}</p></section>
      <AdminToast message={message} />
    </div>
  );
}
