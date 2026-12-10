"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { forgotPasswordAction, type ForgotPasswordState } from "@/lib/actions";

const initial: ForgotPasswordState = { error: null, message: null };

const fieldClass =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none placeholder:text-white/30 transition focus:border-[#22c55e]/60 focus:bg-white/[0.06] focus:ring-4 focus:ring-[#22c55e]/15";

function Submit() {
  const { pending } = useFormStatus();
  const t = useAppCopy();
  return (
    <button
      type="submit"
      disabled={pending}
      className="landing-cta mt-4 flex h-12 w-full items-center justify-center rounded-full text-sm font-semibold text-[#06120a] disabled:opacity-60"
    >
      <span>{pending ? t.auth.forgotPending : t.auth.forgotSubmit}</span>
    </button>
  );
}

export function ForgotForm() {
  const [state, action] = useFormState(forgotPasswordAction, initial);
  const t = useAppCopy();

  return (
    <form action={action} className="space-y-3">
      <label className="block">
        <span className="sr-only">{t.auth.email}</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder={t.auth.email}
          className={fieldClass}
        />
      </label>

      {state.error ? (
        <p className="text-center text-sm text-[#fb7185]">{state.error}</p>
      ) : null}
      {state.message ? (
        <p role="status" className="text-center text-sm text-emerald-200">{state.message}</p>
      ) : null}

      <Submit />

      <p className="pt-2 text-center text-xs text-white/40">
        <Link href="/login" className="text-white/80 hover:text-white">
          {t.auth.backLogin}
        </Link>
      </p>
    </form>
  );
}
