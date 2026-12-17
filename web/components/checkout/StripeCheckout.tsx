"use client";
import { useEffect, useState } from "react";
import { createBillingCheckout, createBillingPortal, getBillingStatus } from "@/lib/billing-actions";
import type { StudioPlanId } from "@/lib/studio-plans";
import { useLandingLocale } from "@/components/landing/LandingLocale";

export function StripeCheckout({ plan, annual = false, portal = false }: { plan?: StudioPlanId; annual?: boolean; portal?: boolean }) {
  const { locale } = useLandingLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    void getBillingStatus().then((result) => { if (active) setConfigured(result.configured); });
    return () => { active = false; };
  }, []);
  async function open() {
    setBusy(true); setError(null);
    const result = portal ? await createBillingPortal() : plan ? await createBillingCheckout(plan, annual) : { error: "Choose a plan." };
    if (result.url && /^https:\/\/(checkout|billing)\.stripe\.com\//.test(result.url)) window.location.assign(result.url);
    else { setError(result.error ?? "Billing unavailable."); setBusy(false); }
  }
  return <div className="space-y-3"><button type="button" disabled={busy || configured !== true} onClick={() => void open()} className="rounded-xl bg-[#4ade80] px-5 py-3 text-sm font-semibold text-[#052414] disabled:opacity-50">
    {busy ? "…" : portal ? locale === "fr" ? "Gérer la facturation" : "Manage billing" : locale === "fr" ? "Continuer vers Stripe" : "Continue to Stripe"}
  </button>{configured === false ? <p role="status" className="text-xs text-white/60">{locale === "fr" ? "La facturation n’est pas encore disponible pour ce compte." : "Billing is not yet available for this account."}</p> : null}{error ? <p role="alert" className="text-sm text-red-300">{error}</p> : null}</div>;
}
