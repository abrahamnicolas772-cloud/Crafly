"use client";
import { useEffect, useState } from "react";
import { paypalAction } from "@/lib/billing-actions";
import type { StudioPlanId } from "@/lib/studio-plans";

export function PayPalCheckout({ plan, annual }: { plan: StudioPlanId; annual: boolean }) {
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { void paypalAction(plan, annual, "status").then(r => setReady(r.configured)); }, [plan, annual]);
  async function checkout() {
    setBusy(true); setError("");
    const result = await paypalAction(plan, annual, "checkout");
    try {
      const url = new URL(result.url ?? "");
      if (url.protocol === "https:" && ["www.paypal.com", "www.sandbox.paypal.com"].includes(url.hostname)) {
        window.location.assign(url.href); return;
      }
    } catch {}
    setError(result.error ?? "PayPal checkout unavailable."); setBusy(false);
  }
  return <div className="mt-4 space-y-2">
    <button type="button" disabled={!ready || busy} onClick={() => void checkout()}
      className="rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">
      {busy ? "…" : "Continue with PayPal"}
    </button>
    {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
  </div>;
}
