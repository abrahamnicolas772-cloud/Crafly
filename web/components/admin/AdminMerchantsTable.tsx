"use client";

import { useEffect, useMemo, useState } from "react";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listAdminTenantsAction, updateAdminTenantStatusAction, type AdminTenantRow, type AdminTenantStatus } from "@/lib/admin-actions";
import { cn } from "@/lib/cn";
import Link from "next/link";
import { AdminToast, useAdminToast } from "./AdminToast";

const PAGE_SIZE = 8;
const PLANS = ["starter", "pro", "scale"] as const;
const STATUSES: AdminTenantStatus[] = ["active", "suspended"];

export function AdminMerchantsTable() {
  const [rows, setRows] = useState<AdminTenantRow[]>([]);
  const [query, setQuery] = useState("");
  const [plan, setPlan] = useState<string>("all");
  const [status, setStatus] = useState<AdminTenantStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const { message, toast } = useAdminToast();
  const t = useAppCopy();

  async function refresh() {
    setLoading(true);
    const result = await listAdminTenantsAction();
    setError(result.error ?? null);
    if (result.data) setRows(result.data);
    setLoading(false);
  }

  useEffect(() => { void refresh(); }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchQ = !q || row.name.toLowerCase().includes(q) || (row.owner_email ?? "").toLowerCase().includes(q);
      return matchQ && (plan === "all" || row.plan === plan) && (status === "all" || row.status === status);
    });
  }, [rows, query, plan, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const slice = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  async function toggleStatus(row: AdminTenantRow) {
    const next: AdminTenantStatus = row.status === "suspended" ? "active" : "suspended";
    setUpdatingId(row.id);
    const result = await updateAdminTenantStatusAction(row.id, next);
    setUpdatingId(null);
    if (result.error) { setError(result.error); return; }
    setRows((current) => current.map((item) => item.id === row.id ? { ...item, status: next } : item));
    toast(t.adminMerchants.toastStatus);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B45309]">{t.adminMerchants.kicker}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{t.adminMerchants.title}</h1>
      </div>
      {error ? <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-sm text-red-100">{error}</p> : null}

      <div className="flex flex-col gap-3 lg:flex-row">
        <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={t.adminMerchants.search} className="h-11 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm outline-none focus:border-[#B45309]/50" />
        <select value={plan} onChange={(event) => { setPlan(event.target.value); setPage(1); }} className="h-11 rounded-xl border border-white/10 bg-[#140a04] px-3 text-sm">
          <option value="all">{t.adminMerchants.allPlans}</option>{PLANS.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select value={status} onChange={(event) => { setStatus(event.target.value as AdminTenantStatus | "all"); setPage(1); }} className="h-11 rounded-xl border border-white/10 bg-[#140a04] px-3 text-sm">
          <option value="all">{t.adminMerchants.allStatuses}</option>{STATUSES.map((item) => <option key={item} value={item}>{t.merchantStatus[item]}</option>)}
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/[0.10] bg-white/[0.035] backdrop-blur-xl">
        <Table>
          <TableHeader><TableRow><TableHead>{t.adminDash.name}</TableHead><TableHead>{t.adminMerchants.email}</TableHead><TableHead>{t.adminDash.plan}</TableHead><TableHead>{t.adminDash.status}</TableHead><TableHead>{t.adminDash.signed}</TableHead><TableHead>{t.adminMerchants.orders}</TableHead><TableHead>{t.adminMerchants.actions}</TableHead></TableRow></TableHeader>
          <TableBody>
            {slice.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row.name}</TableCell><TableCell>{row.owner_email ?? "—"}</TableCell><TableCell className="capitalize">{row.plan}</TableCell>
                <TableCell><Badge>{t.merchantStatus[row.status]}</Badge></TableCell>
                <TableCell>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(row.created_at))}</TableCell>
                <TableCell>{row.orders_processed.toLocaleString()}</TableCell>
                <TableCell><div className="flex flex-wrap gap-2">
                  <Link href={`/admin/merchants/${row.id}`} className="rounded-lg border border-white/10 px-2.5 py-1 text-xs hover:bg-white/10">{t.adminMerchants.see}</Link>
                  <button type="button" disabled={updatingId === row.id} onClick={() => void toggleStatus(row)} className="rounded-lg border border-white/10 px-2.5 py-1 text-xs hover:bg-white/10 disabled:opacity-50">{updatingId === row.id ? t.adminMerchants.updating : row.status === "suspended" ? t.adminMerchants.reactivate : t.adminMerchants.suspend}</button>
                </div></TableCell>
              </TableRow>
            ))}
            {!loading && !error && filtered.length === 0 ? <TableRow><TableCell colSpan={7} className="py-8 text-center text-white/45">{t.adminMerchants.noMerchants}</TableCell></TableRow> : null}
            {loading ? <TableRow><TableCell colSpan={7} className="py-8 text-center text-white/45">{t.adminMerchants.updating}</TableCell></TableRow> : null}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between text-sm text-white/60"><p>{t.adminMerchants.page} {safePage} / {pages}</p><div className="flex gap-2">
        <button type="button" disabled={safePage <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className={cn("rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40")}>{t.adminMerchants.previous}</button>
        <button type="button" disabled={safePage >= pages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40">{t.adminMerchants.next}</button>
      </div></div>
      <AdminToast message={message} />
    </div>
  );
}
