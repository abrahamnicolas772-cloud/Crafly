"use client";

import { useEffect, useMemo, useState } from "react";
import { DashPageHeading, DashStat } from "@/components/dash/DashFrame";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getAdminOverviewAction, listAdminTenantsAction, type AdminOverview, type AdminTenantRow } from "@/lib/admin-actions";
import { Cable, CircleDollarSign, ShoppingBag, Store, Users } from "lucide-react";
import Link from "next/link";
import { Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const PLAN_COLORS = ["#20a464", "#86efac", "#14532d"];

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function moneyLabel(cents: number, currency = "USD") {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: currency.toUpperCase() }).format((Number(cents) || 0) / 100);
}

export function AdminDashboardView() {
  const t = useAppCopy();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [merchants, setMerchants] = useState<AdminTenantRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([getAdminOverviewAction(), listAdminTenantsAction()]).then(([overviewResult, merchantsResult]) => {
      if (!active) return;
      const failure = overviewResult.error || merchantsResult.error;
      if (failure) setError(failure);
      else {
        setError(null);
        setOverview(overviewResult.data ?? null);
        setMerchants(merchantsResult.data ?? []);
      }
      setLoading(false);
    }).catch(() => {
      if (active) {
        setError("Unable to load dashboard data. Please refresh and try again.");
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, []);

  const planData = useMemo(() => (overview?.plans ?? []).map((row) => ({ name: row.plan, value: row.count })), [overview]);
  const monthlyOrders = useMemo(() => (overview?.monthlyOrders ?? []).map((row) => {
    const raw = String(row.month ?? "");
    const date = new Date(raw.length === 7 ? `${raw}-01T12:00:00` : raw);
    return {
      month: Number.isNaN(date.getTime()) ? raw || "—" : new Intl.DateTimeFormat(undefined, { month: "short" }).format(date),
      orders: Number(row.orders) || 0,
    };
  }), [overview]);

  return (
    <div>
      <DashPageHeading tone="admin" kicker={t.adminDash.kicker} title={t.adminDash.title} />
      {error ? <p role="alert" className="mb-4 rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-sm text-red-100">{error}</p> : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <article className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-white/45">{t.adminDash.revenue}</p>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#20a464]/[0.13] text-[#55d98d]"><CircleDollarSign className="h-4 w-4" /></span>
          </div>
          <p className="font-poppins mt-4 text-[1.75rem] font-semibold tracking-tight">
            {loading ? "—" : moneyLabel(overview?.revenue.totalUsdCents ?? 0)}
          </p>
          <div className="mt-2 flex flex-col gap-1">
            <span className="w-fit rounded-full border border-[#20a464]/20 bg-[#20a464]/[0.08] px-2 py-0.5 text-[10px] font-medium text-[#86efac]">
              {loading ? "—" : `${moneyLabel(overview?.revenue.monthUsdCents ?? 0)} ${t.adminDash.revenueMonth}`}
            </span>
            <p className="text-xs leading-5 text-white/40">
              {loading ? "—" : `${(overview?.revenue.paymentCount ?? 0).toLocaleString()} ${t.adminDash.paymentCount}`}
            </p>
          </div>
        </article>
        <DashStat tone="admin" icon={<Users className="h-4 w-4" />} label={t.adminDash.totalMerchants} value={loading ? "—" : String(overview?.tenants.total ?? 0)} />
        <DashStat tone="admin" icon={<Store className="h-4 w-4" />} label={t.adminDash.activeMerchants} value={loading ? "—" : String(overview?.tenants.active ?? 0)} />
        <DashStat tone="admin" icon={<Cable className="h-4 w-4" />} label={t.adminDash.connectedChannels} value={loading ? "—" : String(overview?.connectedChannels ?? 0)} />
        <DashStat tone="admin" icon={<ShoppingBag className="h-4 w-4" />} label={t.adminDash.ordersMonth} value={loading ? "—" : (overview?.orders.this_month ?? 0).toLocaleString()} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-5">
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5 xl:col-span-3">
          <h2 className="font-poppins text-base font-semibold">{t.adminDash.orders12}</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyOrders}>
                <XAxis dataKey="month" stroke="#ffffff40" tick={{ fill: "#ffffff88", fontSize: 12 }} />
                <YAxis allowDecimals={false} stroke="#ffffff40" tick={{ fill: "#ffffff88", fontSize: 12 }} />
                <Tooltip contentStyle={{ background: "#0b110d", border: "1px solid rgba(34,197,94,0.25)", borderRadius: 12 }} />
                <Line type="monotone" dataKey="orders" name={t.adminDash.ordersMonth} stroke="#20a464" strokeWidth={2.5} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5 xl:col-span-2">
          <h2 className="font-poppins text-base font-semibold">{t.adminDash.planSplit}</h2>
          {planData.length ? (
            <>
              <div className="mt-4 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={planData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} isAnimationActive={false}>
                      {planData.map((entry, index) => <Cell key={entry.name} fill={PLAN_COLORS[index] ?? "#20a464"} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "#0b110d", border: "1px solid rgba(34,197,94,0.25)", borderRadius: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 flex flex-wrap gap-3 text-xs text-white/60">
                {planData.map((item, index) => <li key={item.name} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: PLAN_COLORS[index] }} />{item.name} ({item.value})</li>)}
              </ul>
            </>
          ) : <p className="py-16 text-center text-sm text-white/45">{loading ? "—" : t.adminDash.noMerchants}</p>}
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-poppins text-base font-semibold">{t.adminDash.recent}</h2>
          <Link href="/admin/merchants" className="text-[12px] text-[#86efac] hover:text-white">{t.adminDash.seeAll}</Link>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>{t.adminDash.name}</TableHead><TableHead>{t.adminMerchants.email}</TableHead><TableHead>{t.adminDash.plan}</TableHead><TableHead>{t.adminDash.status}</TableHead><TableHead>{t.adminDash.signed}</TableHead></TableRow></TableHeader>
            <TableBody>
              {merchants.slice(0, 5).map((merchant) => (
                <TableRow key={merchant.id}>
                  <TableCell className="font-medium"><Link href={`/admin/merchants/${merchant.id}`} className="hover:text-[#86efac]">{merchant.name}</Link></TableCell>
                  <TableCell>{merchant.owner_email ?? "—"}</TableCell>
                  <TableCell className="capitalize">{merchant.plan}</TableCell>
                  <TableCell><Badge>{t.merchantStatus[merchant.status]}</Badge></TableCell>
                  <TableCell>{dateLabel(merchant.created_at)}</TableCell>
                </TableRow>
              ))}
              {!loading && !error && merchants.length === 0 ? <TableRow><TableCell colSpan={5} className="py-8 text-center text-white/45">{t.adminDash.noMerchants}</TableCell></TableRow> : null}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-poppins text-base font-semibold">{t.adminDash.recentPayments}</h2>
          <span className="text-xs text-white/40">Stripe</span>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>{t.adminDash.merchant}</TableHead><TableHead>{t.adminDash.paymentType}</TableHead><TableHead>{t.adminDash.amount}</TableHead><TableHead>{t.adminDash.paidAt}</TableHead></TableRow></TableHeader>
            <TableBody>
              {(overview?.recentPayments ?? []).map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="font-medium">{payment.merchant_name}</TableCell>
                  <TableCell>{payment.payment_type === "subscription" ? t.adminDash.subscriptionPayment : t.adminDash.singleExportPayment}</TableCell>
                  <TableCell>{moneyLabel(payment.amount_total, payment.currency)}</TableCell>
                  <TableCell>{dateLabel(payment.paid_at)}</TableCell>
                </TableRow>
              ))}
              {!loading && (overview?.recentPayments.length ?? 0) === 0 ? <TableRow><TableCell colSpan={4} className="py-8 text-center text-white/45">{t.adminDash.noPayments}</TableCell></TableRow> : null}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
