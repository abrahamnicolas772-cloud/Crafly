"use client";

import { useFormState, useFormStatus } from "react-dom";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { loginAction, type AuthState } from "@/lib/actions";
import { Turnstile } from "@/components/Turnstile";
import { GoogleAuthButton } from "@/components/GoogleAuthButton";

const initial: AuthState = { error: null };

const fieldClass =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none placeholder:text-white/30 transition focus:border-[#22c55e]/60 focus:bg-white/[0.06] focus:ring-4 focus:ring-[#22c55e]/15";

function Submit({ blocked }: { blocked: boolean }) {
  const { pending } = useFormStatus();
  const t = useAppCopy();
  return (
    <button
      type="submit"
      disabled={pending || blocked}
      className="landing-cta mt-5 flex h-12 w-full items-center justify-center rounded-full text-sm font-semibold text-[#06120a] disabled:opacity-60"
    >
      <span>{pending ? t.auth.loginPending : t.auth.loginSubmit}</span>
    </button>
  );
}
export function LoginForm({ from, turnstileSiteKey }: { from?: string; turnstileSiteKey: string }) {
  const [state, action] = useFormState(loginAction, initial);
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [challengeVersion, setChallengeVersion] = useState(0);
  useEffect(() => {
    if (state === initial) return;
    setTurnstileToken("");
    setChallengeVersion(v => v + 1);
  }, [state]);
  const t = useAppCopy();

  return (
    <form action={action} className="space-y-3">
      {from ? <input type="hidden" name="from" value={from} /> : null}

      <label className="block">
        <span className="mb-1.5 block text-xs text-white/50">{t.auth.email}</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder={t.auth.email}
          className={fieldClass}
        />
      </label>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs text-white/50">{t.auth.password}</span>
          <Link href="/forgot" className="text-xs text-white/35 hover:text-white/70">
            {t.auth.forgotLink}
          </Link>
        </div>
        <label className="relative block">
          <span className="sr-only">{t.auth.password}</span>
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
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
      </div>

      {state.error ? (
        <p className="text-center text-sm text-[#fb7185]">{state.error}</p>
      ) : process.env.NODE_ENV !== "production" ? (
        <p className="whitespace-pre-line text-center text-[11px] leading-relaxed text-white/40">{t.auth.demo}</p>
      ) : null}

      {turnstileSiteKey ? <><input type="hidden" name="turnstileToken" value={turnstileToken} />
        <Turnstile key={challengeVersion} siteKey={turnstileSiteKey} onToken={setTurnstileToken} /></>
        : null}
      <Submit blocked={Boolean(turnstileSiteKey && !turnstileToken)} />

      <GoogleAuthButton />

      <p className="pt-2 text-center text-xs text-white/40">
        {t.auth.noAccount}{" "}
        <Link href={`/signup${from ? `?from=${encodeURIComponent(from)}` : ""}`} className="text-white/80 hover:text-white">
          {t.auth.createAccount}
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
