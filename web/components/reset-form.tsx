"use client";

import { useFormState, useFormStatus } from "react-dom";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { resetPasswordAction, type AuthState } from "@/lib/actions";

const initial: AuthState = { error: null };

const fieldClass =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none placeholder:text-white/30 transition focus:border-[#E11D48]/50 focus:bg-white/[0.06] focus:ring-4 focus:ring-[#E11D48]/15";

function Submit() {
  const { pending } = useFormStatus();
  const t = useAppCopy();
  return (
    <button
      type="submit"
      disabled={pending}
      className="btn-glass btn-glass-primary mt-5 h-11 w-full text-sm font-semibold disabled:opacity-60"
    >
      <span>{pending ? t.auth.resetPending : t.auth.resetSubmit}</span>
    </button>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useFormState(resetPasswordAction, initial);
  const [show, setShow] = useState(false);
  const t = useAppCopy();

  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="token" value={token} />

      <label className="relative block">
        <span className="sr-only">{t.auth.newPassword}</span>
        <input
          name="password"
          type={show ? "text" : "password"}
          autoComplete="new-password"
          required
          minLength={12}
          placeholder={t.auth.newPassword}
          className={`${fieldClass} pr-11`}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute inset-y-0 right-3 text-white/35 hover:text-white/70"
          aria-label={show ? t.auth.hidePassword : t.auth.showPassword}
        >
          <EyeIcon crossed={show} />
        </button>
      </label>

      <label className="block">
        <span className="sr-only">{t.auth.confirmPassword}</span>
        <input
          name="confirm"
          type={show ? "text" : "password"}
          autoComplete="new-password"
          required
          minLength={12}
          placeholder={t.auth.confirmPassword}
          className={fieldClass}
        />
      </label>

      {state.error ? (
        <p className="text-center text-sm text-[#fb7185]">{state.error}</p>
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

function EyeIcon({ crossed }: { crossed: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
      {crossed ? <path d="M4 4l16 16" /> : null}
    </svg>
  );
}
