"use client";

import { DashPageHeading, DashStat } from "@/components/dash/DashFrame";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ADMIN_ALERTS,
  ADMIN_KPI,
  MRR_SERIES,
  PLAN_SPLIT,
  RECENT_MERCHANTS,
} from "@/lib/mock-admin";
import { AlertTriangle, ShoppingBag, Store, TrendingUp, Users } from "lucide-react";
import Link from "next/link";
import { Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const PLAN_COLORS = ["#B45309", "#E11D48", "#F5D0A9"];

export function AdminDashboardView() {
  const t = useAppCopy();
  const mrrData = MRR_SERIES.map((row) => ({ month: row.month, mrr: row.mrr }));
  const planData = PLAN_SPLIT.map((row) => ({ name: row.name, value: row.value }));

  return (
    <div>
      <DashPageHeading tone="admin" kicker={t.adminDash.kicker} title={t.adminDash.title} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DashStat
          tone="admin"
          icon={<TrendingUp className="h-4 w-4" />}
          label={t.adminDash.mrr}
          value={`${ADMIN_KPI.mrr.toLocaleString("fr-FR")} $`}
          hint={`+${ADMIN_KPI.mrrGrowth}%`}
        />
        <DashStat
          tone="admin"
          icon={<Users className="h-4 w-4" />}
          label={t.adminDash.activeMerchants}
          value={String(ADMIN_KPI.activeMerchants)}
        />
        <DashStat tone="admin" icon={<AlertTriangle className="h-4 w-4" />} label={t.adminDash.churn} value={`${ADMIN_KPI.churn} %`} />
        <DashStat
          tone="admin"
          icon={<ShoppingBag className="h-4 w-4" />}
          label={t.adminDash.ordersMonth}
          value={ADMIN_KPI.ordersThisMonth.toLocaleString("fr-FR")}
        />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-5">
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5 xl:col-span-3">
          <h2 className="font-poppins text-base font-semibold">{t.adminDash.mrr12}</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mrrData}>
                <XAxis dataKey="month" stroke="#ffffff40" tick={{ fill: "#ffffff88", fontSize: 12 }} />
                <YAxis stroke="#ffffff40" tick={{ fill: "#ffffff88", fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ background: "#140a04", border: "1px solid rgba(180,83,9,0.35)", borderRadius: 12 }}
                  formatter={(value) => [`${value} $`, "MRR"]}
                />
                <Line type="monotone" dataKey="mrr" stroke="#B45309" strokeWidth={2.5} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5 xl:col-span-2">
          <h2 className="font-poppins text-base font-semibold">{t.adminDash.planSplit}</h2>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={planData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} isAnimationActive={false}>
                  {planData.map((entry, index) => (
                    <Cell key={entry.name} fill={PLAN_COLORS[index] ?? "#B45309"} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "#140a04", border: "1px solid rgba(180,83,9,0.35)", borderRadius: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 flex flex-wrap gap-3 text-xs text-white/60">
            {planData.map((item, index) => (
              <li key={item.name} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: PLAN_COLORS[index] }} />
                {item.name} ({item.value})
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-5">
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5 xl:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-poppins text-base font-semibold">{t.adminDash.recent}</h2>
            <Link href="/admin/merchants" className="text-[12px] text-amber-200/80 hover:text-amber-100">
              {t.adminDash.seeAll}
            </Link>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.adminDash.name}</TableHead>
                  <TableHead>{t.adminDash.plan}</TableHead>
                  <TableHead>{t.adminDash.status}</TableHead>
                  <TableHead>{t.adminDash.signed}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {RECENT_MERCHANTS.map((merchant) => (
                  <TableRow key={merchant.id}>
                    <TableCell className="font-medium">{merchant.name}</TableCell>
                    <TableCell>{merchant.plan}</TableCell>
                    <TableCell>
                      <Badge>{t.merchantStatus[merchant.status]}</Badge>
                    </TableCell>
                    <TableCell>{merchant.signedUpLabel}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
        <section className="rounded-2xl border border-[#B45309]/30 bg-[#B45309]/10 p-5 xl:col-span-2">
          <h2 className="font-poppins flex items-center gap-2 text-base font-semibold">
            <Store className="h-4 w-4 text-[#B45309]" />
            {t.adminDash.alerts}
          </h2>
          <ul className="mt-4 space-y-3">
            {ADMIN_ALERTS.map((alert) => (
              <li key={alert.id} className="rounded-xl border border-white/10 bg-black/25 px-4 py-3">
                <p className="text-sm font-medium">{t.alerts[alert.id].title}</p>
                <p className="mt-1 text-sm text-white/60">{t.alerts[alert.id].body}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
