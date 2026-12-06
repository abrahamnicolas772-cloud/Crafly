"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { payStudioAction, type PayState } from "@/lib/actions";
import type { StudioPlan } from "@/lib/studio-plans";
import Link from "next/link";
import { useFormState, useFormStatus } from "react-dom";

const initial: PayState = { error: null };

function Submit({ amount }: { amount: string }) {
  const { pending } = useFormStatus();
  const t = useAppCopy();
  return (
    <button type="submit" disabled={pending} className="btn-glass btn-glass-primary mt-2 h-12 w-full text-sm font-semibold disabled:opacity-60">
      <span>{pending ? t.checkout.paying : t.checkout.pay(amount)}</span>
    </button>
  );
}

export function CheckoutForm({ plan, accountName, annual = false }: { plan: StudioPlan; accountName: string; annual?: boolean }) {
  const [state, action] = useFormState(payStudioAction, initial);
  const t = useAppCopy();

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="plan" value={plan.id} />
      <input type="hidden" name="billing" value={annual ? "annual" : "monthly"} />
      {state.error ? (
        <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-100">{state.error}</p>
      ) : null}
      <label className="block text-sm">
        {t.checkout.cardName}
        <input
          name="cardName"
          type="text"
          required
          defaultValue={accountName}
          autoComplete="cc-name"
          className="mt-1.5 h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm outline-none focus:border-[#E11D48]/50"
        />
      </label>
      <label className="block text-sm">
        {t.checkout.cardNumber}
        <input
          name="cardNumber"
          type="text"
          inputMode="numeric"
          required
          placeholder="4242 4242 4242 4242"
          autoComplete="cc-number"
          maxLength={19}
          className="mt-1.5 h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm tracking-wide outline-none focus:border-[#E11D48]/50"
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">
          {t.checkout.expiry}
          <input
            name="expiry"
            type="text"
            required
            placeholder={t.checkout.expiryPh}
            autoComplete="cc-exp"
            maxLength={5}
            className="mt-1.5 h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm outline-none focus:border-[#E11D48]/50"
          />
        </label>
        <label className="block text-sm">
          {t.checkout.cvc}
          <input
            name="cvc"
            type="text"
            inputMode="numeric"
            required
            placeholder="123"
            autoComplete="cc-csc"
            maxLength={4}
            className="mt-1.5 h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm outline-none focus:border-[#E11D48]/50"
          />
        </label>
      </div>
      <Submit amount={annual ? String(Number(plan.price) * 12) : plan.price} />
      <p className="text-center text-xs text-white/35">{t.checkout.mock}</p>
      <p className="text-center text-xs">
        <Link href="/pricing" className="text-white/45 underline-offset-2 hover:text-white hover:underline">
          Retour aux tarifs
        </Link>
      </p>
    </form>
  );
}
