"use client";

import { setupAdminAction, type AdminSetupState } from "@/lib/actions";
import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";

const initial: AdminSetupState = { error: null, message: null };
const fieldClass = "mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#4ade80]/60";

function Submit() {
  const { pending } = useFormStatus();
  return <button disabled={pending} className="landing-cta mt-3 h-11 w-full rounded-full text-sm font-semibold text-[#06120a] disabled:opacity-60">{pending ? "Setting up…" : "Set administrator password"}</button>;
}

export function SetupAdminForm() {
  const [state, action] = useFormState(setupAdminAction, initial);
  const [token, setToken] = useState("");

  useEffect(() => {
    const value = window.location.hash.slice(1);
    setToken(value);
    if (value) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="bootstrapToken" value={token} />
      <label className="block text-xs text-white/60">Administrator email
        <input name="email" type="email" autoComplete="email" required defaultValue="abrahamnicolas772@gmail.com" className={fieldClass} />
      </label>
      <label className="block text-xs text-white/60">New password
        <input name="password" type="password" autoComplete="new-password" minLength={12} required className={fieldClass} />
      </label>
      <label className="block text-xs text-white/60">Confirm password
        <input name="confirm" type="password" autoComplete="new-password" minLength={12} required className={fieldClass} />
      </label>
      {state.error ? <p role="alert" className="text-center text-sm text-rose-300">{state.error}</p> : null}
      {state.message ? <p role="status" className="text-center text-sm text-[#86efac]">{state.message}</p> : null}
      <Submit />
    </form>
  );
}
