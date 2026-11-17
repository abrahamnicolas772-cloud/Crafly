"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { CHANNELS } from "@/lib/mock-merchant";
import { Cable } from "lucide-react";
import { MerchantToast, useMerchantToast } from "./MerchantToast";

export function MerchantIntegrations() {
  const { message, toast } = useMerchantToast();
  const t = useAppCopy();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E11D48]">{t.merchantIntegrations.kicker}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{t.merchantIntegrations.title}</h1>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {CHANNELS.map((channel) => (
          <article key={channel.id} className="rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5 backdrop-blur-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E11D48]/15 text-[#E11D48]">
                  <Cable className="h-4 w-4" />
                </span>
                <h2 className="text-lg font-semibold">{channel.name}</h2>
              </div>
              <span
                className={
                  channel.connected
                    ? "rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-xs text-emerald-100"
                    : "rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-white/55"
                }
              >
                {channel.connected ? t.merchantDash.connected : t.merchantDash.disconnected}
              </span>
            </div>
            <p className="mt-6 text-sm text-white/55">{t.merchantIntegrations.orders}</p>
            <p className="mt-1 text-3xl font-semibold">{channel.orders}</p>
            <button
              type="button"
              onClick={() => toast(t.merchantIntegrations.soon)}
              className="mt-6 h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] text-sm font-medium hover:bg-white/[0.08]"
            >
              {t.merchantIntegrations.connect}
            </button>
          </article>
        ))}
      </div>
      <MerchantToast message={message} />
    </div>
  );
}
