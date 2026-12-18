"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { LanguageToggle } from "@/components/landing/LanguageToggle";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { payStudioAction, type PayState } from "@/lib/actions";
import Link from "next/link";
import { useFormState, useFormStatus } from "react-dom";

const initial: PayState = { error: null };

const PLANS = [
  { id: "starter" as const, name: "Starter", price: "14.99 $" },
  { id: "pro" as const, name: "Pro", price: "39.99 $" },
  { id: "scale" as const, name: "Scale", price: "119.99 $" },
];

function Submit() {
  const { pending } = useFormStatus();
  const t = useAppCopy();
  return (
    <button type="submit" disabled={pending} className="btn-glass btn-glass-primary mt-2 h-12 w-full text-sm font-semibold disabled:opacity-60">
      <span>{pending ? t.pay.pending : t.pay.submit}</span>
    </button>
  );
}

export default function PayPage() {
  const t = useAppCopy();
  const paymentsEnabled = process.env.NODE_ENV !== "production";
  const [state, action] = useFormState(payStudioAction, initial);
  const details = { starter: t.pay.starter, pro: t.pay.pro, scale: t.pay.scale };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#031b12] px-4 py-10 text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 50% 0%, rgba(34,197,94,0.35), transparent 58%), radial-gradient(ellipse 40% 40% at 80% 100%, rgba(20,83,45,0.35), transparent 55%)",
        }}
      />
      <div className="relative w-full max-w-lg rounded-3xl border border-white/[0.08] bg-white/[0.03] p-8 shadow-[0_40px_120px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center" aria-label="CustomifyPro">
            <BrandLogo heightClass="h-8" />
          </Link>
          <LanguageToggle />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{t.pay.title}</h1>
        {paymentsEnabled ? <>
        <p className="mt-2 text-sm text-white/50">{t.pay.lead}</p>
        <form action={action} className="mt-8 space-y-3">
          {state.error ? (
            <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-100">{state.error}</p>
          ) : null}
          {PLANS.map((plan, index) => (
            <label
              key={plan.id}
              className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 has-[:checked]:border-[#4ade80]/60 has-[:checked]:bg-[#4ade80]/10"
            >
              <input type="radio" name="plan" value={plan.id} defaultChecked={index === 1} className="mt-1 accent-[#4ade80]" />
              <span>
                <span className="flex items-baseline gap-2">
                  <span className="font-semibold">{plan.name}</span>
                  <span className="text-sm text-white/60">{plan.price} {t.pay.month}</span>
                </span>
                <span className="mt-0.5 block text-xs text-white/45">{details[plan.id]}</span>
              </span>
            </label>
          ))}
          <Submit />
        </form>
        <p className="mt-4 text-center text-xs text-white/35">{t.pay.mock}</p>
        </> : <>
          <p className="mt-3 text-sm leading-6 text-white/55">{t.pay.notActiveLead}</p>
          <Link href="/pricing" className="mt-6 inline-flex h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-medium hover:bg-white/[0.06]">{t.pay.backPricing}</Link>
        </>}
      </div>
    </main>
  );
}
