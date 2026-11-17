"use client";

import { DashPageHeading } from "@/components/dash/DashFrame";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { CLIENT_ORDERS } from "@/lib/mock-client";

export function ClientOrders() {
  const t = useAppCopy();
  return (
    <div>
      <DashPageHeading tone="client" kicker={t.clientOrders.kicker} title={t.clientOrders.title} />
      <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.035]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/[0.07] text-[11px] uppercase tracking-wide text-white/40">
            <tr>
              <th className="px-4 py-3 font-medium">{t.clientOrders.order}</th>
              <th className="px-4 py-3 font-medium">{t.clientOrders.product}</th>
              <th className="px-4 py-3 font-medium">{t.clientOrders.date}</th>
              <th className="px-4 py-3 font-medium">{t.clientOrders.status}</th>
              <th className="px-4 py-3 font-medium text-right">{t.clientOrders.total}</th>
            </tr>
          </thead>
          <tbody>
            {CLIENT_ORDERS.map((order) => (
              <tr key={order.id} className="border-b border-white/[0.05] last:border-0">
                <td className="px-4 py-3 font-medium">{order.id}</td>
                <td className="px-4 py-3 text-white/70">{t.clientItems[order.id].title}</td>
                <td className="px-4 py-3 text-white/50">{order.dateLabel}</td>
                <td className="px-4 py-3 text-white/70">{t.clientStatus[order.status]}</td>
                <td className="px-4 py-3 text-right">{order.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
