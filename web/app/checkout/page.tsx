"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { LanguageToggle } from "@/components/landing/LanguageToggle";
import { useAppCopy, useLandingCopy } from "@/components/landing/LandingLocale";
import { CheckoutLegal } from "@/components/studio/CheckoutLegal";
import { getStudioPlan } from "@/lib/studio-plans";
import { Check } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function CheckoutInner() {
  const t = useAppCopy();
  const landing = useLandingCopy();
  const searchParams = useSearchParams();
  const plan = getStudioPlan(searchParams.get("plan") ?? undefined);
  const annual = searchParams.get("billing") === "annual";
  const paymentsEnabled = process.env.NODE_ENV !== "production";
  if (!plan) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0a0002] text-white">
        <Link href="/pricing" className="text-sm text-white/60 hover:text-white">
          {t.pricingPage.kicker}
        </Link>
      </main>
    );
  }
  const items = t.plans[plan.id];
  const detail = plan.id === "starter" ? t.plans.starterDetail : plan.id === "pro" ? t.plans.proDetail : t.plans.scaleDetail;

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#0a0002] px-4 py-10 text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 50% 0%, rgba(225,29,72,0.28), transparent 58%), radial-gradient(ellipse 40% 40% at 80% 100%, rgba(127,29,29,0.28), transparent 55%)",
        }}
      />
      <div className="relative mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/pricing" className="inline-flex items-center" aria-label="CustomifyPro">
            <BrandLogo heightClass="h-8" />
          </Link>
          <LanguageToggle />
        </div>
        <p className="text-xs uppercase tracking-[0.18em] text-white/35">{t.checkout.kicker}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{t.checkout.title}</h1>
        <p className="mt-2 max-w-xl text-sm text-white/50">{t.checkout.confirm(plan.name)}</p>
        <div className="mt-10 grid gap-4 lg:grid-cols-[1fr_1.1fr]">
          <section className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-7 backdrop-blur-2xl">
            <p className="text-xs text-white/40">{t.checkout.recap}</p>
            <h2 className="mt-2 text-xl font-semibold">{plan.name}</h2>
            <p className="mt-1 text-[2rem] tracking-tight">
              {annual ? `$${Number(plan.price) * 12}` : `$${plan.price}`}
              <span className="text-sm text-white/35"> {annual ? landing.pricing.annualTotal : t.checkout.month}</span>
            </p>
            <p className="mt-1 text-sm text-white/45">{detail}</p>
            <ul className="mt-6 space-y-2 text-sm text-white/55">
              {items.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#E11D48]" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-7 shadow-[0_40px_120px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
            {paymentsEnabled ? <>
              <h2 className="text-lg font-semibold">{t.checkout.payment}</h2>
              <p className="mt-1 text-sm text-white/45">{t.checkout.testCard}</p>
              <div className="mt-6"><CheckoutForm plan={plan} accountName="" annual={annual} /><CheckoutLegal /></div>
            </> : <>
              <h2 className="text-lg font-semibold">{t.checkout.notActive}</h2>
              <p className="mt-2 text-sm leading-6 text-white/55">{t.checkout.notActiveLead}</p>
              <Link href="/pricing" className="mt-6 inline-flex h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-medium hover:bg-white/[0.06]">{t.checkout.backPricing}</Link>
            </>}
          </section>
        </div>
      </div>
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense>
      <CheckoutInner />
    </Suspense>
  );
}
