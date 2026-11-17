"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ADMIN_PLANS,
  ADMIN_SUBSCRIPTIONS,
  SUB_STATUSES,
  type AdminPlan,
  type SubscriptionStatus,
} from "@/lib/mock-admin";
import { cn } from "@/lib/cn";
import { useMemo, useState } from "react";

export function AdminSubscriptions() {
  const t = useAppCopy();
  const [plan, setPlan] = useState<AdminPlan | "all">("all");
  const [status, setStatus] = useState<SubscriptionStatus | "all">("all");

  const rows = useMemo(
    () =>
      ADMIN_SUBSCRIPTIONS.filter((row) => (plan === "all" ? true : row.plan === plan)).filter((row) =>
        status === "all" ? true : row.status === status,
      ),
    [plan, status],
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B45309]">{t.adminSubs.kicker}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{t.adminSubs.title}</h1>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={plan}
          onChange={(event) => setPlan(event.target.value as AdminPlan | "all")}
          className="h-11 rounded-xl border border-white/10 bg-[#140a04] px-3 text-sm"
        >
          <option value="all">{t.adminSubs.allPlans}</option>
          {ADMIN_PLANS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value as SubscriptionStatus | "all")}
          className="h-11 rounded-xl border border-white/10 bg-[#140a04] px-3 text-sm"
        >
          <option value="all">{t.adminSubs.allStatuses}</option>
          {SUB_STATUSES.map((item) => (
            <option key={item} value={item}>
              {t.subStatus[item]}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/[0.10] bg-white/[0.035] backdrop-blur-xl">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t.adminSubs.merchant}</TableHead>
              <TableHead>{t.adminSubs.plan}</TableHead>
              <TableHead>{t.adminSubs.amount}</TableHead>
              <TableHead>{t.adminSubs.status}</TableHead>
              <TableHead>{t.adminSubs.nextBill}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row.merchantName}</TableCell>
                <TableCell>{row.plan}</TableCell>
                <TableCell>{row.amount} $</TableCell>
                <TableCell>
                  <Badge className={cn(row.status === "past_due" && "border-red-400/30 bg-red-500/10 text-red-100")}>
                    {t.subStatus[row.status]}
                  </Badge>
                </TableCell>
                <TableCell>{row.nextBillingLabel}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
