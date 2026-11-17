"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ADMIN_MERCHANTS,
  ADMIN_PLANS,
  MERCHANT_STATUSES,
  type AdminMerchant,
  type AdminPlan,
  type MerchantStatus,
} from "@/lib/mock-admin";
import { cn } from "@/lib/cn";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AdminToast, useAdminToast } from "./AdminToast";

const PAGE_SIZE = 5;

export function AdminMerchantsTable() {
  const [rows, setRows] = useState<AdminMerchant[]>(ADMIN_MERCHANTS);
  const [query, setQuery] = useState("");
  const [plan, setPlan] = useState<AdminPlan | "all">("all");
  const [status, setStatus] = useState<MerchantStatus | "all">("all");
  const [page, setPage] = useState(1);
  const { message, toast } = useAdminToast();
  const t = useAppCopy();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchQ = !q || row.name.toLowerCase().includes(q) || row.email.toLowerCase().includes(q);
      const matchPlan = plan === "all" || row.plan === plan;
      const matchStatus = status === "all" || row.status === status;
      return matchQ && matchPlan && matchStatus;
    });
  }, [rows, query, plan, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const slice = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function suspend(id: string) {
    setRows((current) =>
      current.map((row) =>
        row.id === id ? { ...row, status: row.status === "suspended" ? "active" : "suspended" } : row,
      ),
    );
    toast(t.adminMerchants.toastStatus);
  }

  function cyclePlan(id: string) {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== id) return row;
        const index = ADMIN_PLANS.indexOf(row.plan);
        const next = ADMIN_PLANS[(index + 1) % ADMIN_PLANS.length];
        return { ...row, plan: next };
      }),
    );
    toast(t.adminMerchants.toastPlan);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B45309]">{t.adminMerchants.kicker}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{t.adminMerchants.title}</h1>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row">
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder={t.adminMerchants.search}
          className="h-11 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm outline-none focus:border-[#B45309]/50"
        />
        <select
          value={plan}
          onChange={(event) => {
            setPlan(event.target.value as AdminPlan | "all");
            setPage(1);
          }}
          className="h-11 rounded-xl border border-white/10 bg-[#140a04] px-3 text-sm"
        >
          <option value="all">{t.adminMerchants.allPlans}</option>
          {ADMIN_PLANS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as MerchantStatus | "all");
            setPage(1);
          }}
          className="h-11 rounded-xl border border-white/10 bg-[#140a04] px-3 text-sm"
        >
          <option value="all">{t.adminMerchants.allStatuses}</option>
          {MERCHANT_STATUSES.map((item) => (
            <option key={item} value={item}>
              {t.merchantStatus[item]}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/[0.10] bg-white/[0.035] backdrop-blur-xl">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t.adminDash.name}</TableHead>
              <TableHead>{t.adminMerchants.email}</TableHead>
              <TableHead>{t.adminDash.plan}</TableHead>
              <TableHead>{t.adminDash.status}</TableHead>
              <TableHead>{t.adminDash.signed}</TableHead>
              <TableHead>{t.adminMerchants.mrr}</TableHead>
              <TableHead>{t.adminMerchants.actions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {slice.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row.name}</TableCell>
                <TableCell>{row.email}</TableCell>
                <TableCell>{row.plan}</TableCell>
                <TableCell>
                  <Badge>{t.merchantStatus[row.status]}</Badge>
                </TableCell>
                <TableCell>{row.signedUpLabel}</TableCell>
                <TableCell>{row.mrr} $</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/admin/merchants/${row.id}`} className="rounded-lg border border-white/10 px-2.5 py-1 text-xs hover:bg-white/10">
                      {t.adminMerchants.see}
                    </Link>
                    <button type="button" onClick={() => suspend(row.id)} className="rounded-lg border border-white/10 px-2.5 py-1 text-xs hover:bg-white/10">
                      {row.status === "suspended" ? t.adminMerchants.reactivate : t.adminMerchants.suspend}
                    </button>
                    <button type="button" onClick={() => cyclePlan(row.id)} className="rounded-lg border border-[#B45309]/40 px-2.5 py-1 text-xs text-amber-100 hover:bg-[#B45309]/20">
                      {t.adminMerchants.changePlan}
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-white/60">
        <p>
          Page {safePage} / {pages}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className={cn("rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40")}
          >
            Précédent
          </button>
          <button
            type="button"
            disabled={safePage >= pages}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40"
          >
            Suivant
          </button>
        </div>
      </div>
      <AdminToast message={message} />
    </div>
  );
}
