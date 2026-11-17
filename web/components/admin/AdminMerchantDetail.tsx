"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ADMIN_PLANS, type AdminMerchant, type AdminPlan } from "@/lib/mock-admin";
import Link from "next/link";
import { useState } from "react";
import { AdminToast, useAdminToast } from "./AdminToast";

export function AdminMerchantDetail({ merchant }: { merchant: AdminMerchant }) {
  const t = useAppCopy();
  const [plan, setPlan] = useState<AdminPlan>(merchant.plan);
  const [status, setStatus] = useState(merchant.status);
  const { message, toast } = useAdminToast();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/merchants" className="text-xs text-amber-200/70 hover:text-amber-100">
          ← {t.adminNav.merchants}
        </Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#B45309]">{t.adminNav.merchantFile}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{merchant.name}</h1>
      </div>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">Profil</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-white/45">Email</dt>
            <dd className="mt-1 text-sm">{merchant.email}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-white/45">Inscription</dt>
            <dd className="mt-1 text-sm">{merchant.signedUpLabel}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-white/45">Plan</dt>
            <dd className="mt-1 text-sm">{plan}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-white/45">Statut</dt>
            <dd className="mt-1">
              <Badge>{t.merchantStatus[status]}</Badge>
            </dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          <select
            value={plan}
            onChange={(event) => {
              setPlan(event.target.value as AdminPlan);
              toast(t.adminMerchants.toastPlan);
            }}
            className="h-10 rounded-xl border border-white/10 bg-[#140a04] px-3 text-sm"
          >
            {ADMIN_PLANS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setStatus((current) => (current === "suspended" ? "active" : "suspended"));
              toast(t.adminMerchants.toastStatus);
            }}
            className="h-10 rounded-xl border border-[#B45309]/40 px-4 text-sm text-amber-100"
          >
            {status === "suspended" ? t.adminMerchants.reactivate : t.adminMerchants.suspend}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">Historique facturation</h2>
        <div className="mt-4 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Facture</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Montant</TableHead>
                <TableHead>Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {merchant.invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell>{invoice.id}</TableCell>
                  <TableCell>{invoice.dateLabel}</TableCell>
                  <TableCell>{invoice.amount} $</TableCell>
                  <TableCell>{invoice.status === "paid" ? "Payée" : invoice.status === "failed" ? "Échouée" : "Ouverte"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">Commandes traitées</h2>
        <p className="mt-3 text-3xl font-semibold">{merchant.ordersProcessed}</p>
      </section>

      <section className="rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold">Canaux connectés</h2>
        <ul className="mt-4 space-y-2">
          {merchant.channels.map((channel) => (
            <li key={channel.id} className="flex items-center justify-between rounded-xl border border-white/10 px-3 py-2 text-sm">
              <span>{channel.name}</span>
              <span className={channel.connected ? "text-emerald-300" : "text-white/40"}>
                {channel.connected ? "Connecté" : "Non connecté"}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <AdminToast message={message} />
    </div>
  );
}
