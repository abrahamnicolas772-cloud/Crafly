"use client";

import { DashPageHeading, DashStat } from "@/components/dash/DashFrame";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { Palette, ShoppingBag, Sparkles } from "lucide-react";
import Link from "next/link";

export function ClientDashboardView({ studioPaid, name }: { studioPaid: boolean; name: string }) {
  const t = useAppCopy();
  const studioHref = studioPaid ? "/studio" : "/pricing";

  return (
    <div>
      <DashPageHeading
        tone="client"
        kicker={t.clientDash.kicker}
        title={`${t.clientDash.hello}, ${name}`}
        action={<Link href={studioHref} className="inline-flex h-10 items-center justify-center rounded-lg bg-[#E11D48] px-4 text-[13px] font-semibold text-white">{studioPaid ? t.clientDash.openStudio : t.clientDash.unlockStudio}</Link>}
      />
      <div className="grid gap-4 md:grid-cols-3">
        <DashStat tone="client" label={t.clientDash.creations} value="0" icon={<Sparkles className="h-4 w-4" />} />
        <DashStat tone="client" label={t.clientDash.filesReady} value="0" icon={<Palette className="h-4 w-4" />} />
        <DashStat tone="client" label={t.clientDash.orders} value="0" icon={<ShoppingBag className="h-4 w-4" />} />
      </div>
      <section className="mt-6 rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#E11D48]/18 to-white/[0.03] p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-200/80">Studio</p>
        <h2 className="font-poppins mt-2 text-xl font-semibold">{t.clientDash.personalizeTitle}</h2>
        <p className="mt-2 max-w-lg text-sm text-white/55">{t.clientDash.personalizeBody}</p>
        <Link href={studioHref} className="mt-5 inline-flex h-10 items-center rounded-lg border border-white/15 bg-white/10 px-4 text-[13px] font-medium hover:bg-white/15">{t.clientDash.continue}</Link>
      </section>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5">
          <h2 className="font-poppins text-base font-semibold">{t.clientDash.recent}</h2>
          <p className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-white/45">{t.clientDash.noCreations}</p>
        </section>
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-5">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-poppins text-base font-semibold">{t.clientDash.myOrders}</h2><Link href="/client/orders" className="text-[12px] text-white/45 hover:text-white">{t.clientDash.seeAll}</Link></div>
          <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-white/45">{t.clientDash.noOrders}</p>
        </section>
      </div>
    </div>
  );
}
