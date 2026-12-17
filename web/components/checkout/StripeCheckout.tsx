"use client";
import { useState } from "react";
import { createBillingCheckout, createBillingPortal } from "@/lib/billing-actions";
import type { StudioPlanId } from "@/lib/studio-plans";
import { useLandingLocale } from "@/components/landing/LandingLocale";

export function StripeCheckout({ plan, annual = false, portal = false }: { plan?: StudioPlanId; annual?: boolean; portal?: boolean }) {
  const { locale } = useLandingLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function open() {
    setBusy(true); setError(null);
    const result = portal ? await createBillingPortal() : plan ? await createBillingCheckout(plan, annual) : { error: "Choose a plan." };
    if (result.url && /^https:\/\/(checkout|billing)\.stripe\.com\//.test(result.url)) window.location.assign(result.url);
    else { setError(result.error ?? "Billing unavailable."); setBusy(false); }
  }
  return <div className="space-y-3"><button type="button" disabled={busy} onClick={() => void open()} className="rounded-xl bg-[#4ade80] px-5 py-3 text-sm font-semibold text-[#052414] disabled:opacity-50">
    {busy ? "…" : portal ? locale === "fr" ? "Gérer la facturation" : "Manage billing" : locale === "fr" ? "Continuer vers Stripe" : "Continue to Stripe"}
  </button>{error ? <p role="alert" className="text-sm text-red-300">{error}</p> : null}</div>;
}
