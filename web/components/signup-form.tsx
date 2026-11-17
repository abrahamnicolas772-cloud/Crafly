"use client";

import { useFormState, useFormStatus } from "react-dom";
import { useState } from "react";
import Link from "next/link";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { registerAction, type AuthState } from "@/lib/actions";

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
      <span>{pending ? t.auth.signupPending : t.auth.signupSubmit}</span>
    </button>
  );
}

export function SignupForm({ from }: { from?: string }) {
  const [state, action] = useFormState(registerAction, initial);
  const [showPassword, setShowPassword] = useState(false);
  const t = useAppCopy();

  return (
    <form action={action} className="space-y-3">
      {from ? <input type="hidden" name="from" value={from} /> : null}

      <label className="block">
        <span className="sr-only">{t.auth.shopName}</span>
        <input
          name="tenantName"
          type="text"
          autoComplete="organization"
          required
          minLength={2}
          placeholder={t.auth.shopName}
          className={fieldClass}
        />
      </label>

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

      <label className="relative block">
        <span className="sr-only">{t.auth.password}</span>
        <input
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          required
          minLength={8}
          placeholder={t.auth.password}
          className={`${fieldClass} pr-11`}
        />
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          className="absolute inset-y-0 right-3 text-white/35 hover:text-white/70"
          aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
        >
          <EyeIcon crossed={showPassword} />
        </button>
      </label>

      {state.error ? (
        <p className="text-center text-sm text-[#fb7185]">{state.error}</p>
      ) : null}

      <Submit />

      <div className="flex items-center gap-3 py-3">
        <span className="h-px flex-1 bg-white/10" />
        <span className="text-[11px] text-white/35">{t.auth.orContinue}</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-sm font-medium text-white/80 backdrop-blur-md transition hover:bg-white/[0.08]"
        >
          <FacebookIcon />
          Facebook
        </button>
        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-sm font-medium text-white/80 backdrop-blur-md transition hover:bg-white/[0.08]"
        >
          <GoogleIcon />
          Google
        </button>
      </div>

      <p className="pt-2 text-center text-xs text-white/40">
        {t.auth.hasAccount}{" "}
        <Link href="/login" className="text-white/80 hover:text-white">
          {t.auth.loginSubmit}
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

function FacebookIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.09 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.8-4.7 4.54-4.7 1.32 0 2.7.24 2.7.24v2.97h-1.52c-1.5 0-1.97.93-1.97 1.89v2.26h3.35l-.54 3.49h-2.81V24C19.61 23.09 24 18.1 24 12.07z"
      />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M12 10.2v3.6h5.1c-.2 1.2-1.5 3.6-5.1 3.6-3.1 0-5.6-2.5-5.6-5.6S8.9 6.2 12 6.2c1.8 0 3 .7 3.7 1.4l2.5-2.4C16.7 3.7 14.6 2.8 12 2.8 6.9 2.8 2.8 6.9 2.8 12S6.9 21.2 12 21.2c5.3 0 8.8-3.7 8.8-8.9 0-.6-.1-1-.1-1.5H12z"
      />
    </svg>
  );
}
