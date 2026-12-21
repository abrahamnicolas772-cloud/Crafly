"use client";

import { AuthPanel } from "@/components/auth-panel";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { LoginForm } from "@/components/login-form";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function LoginInner({ turnstileSiteKey }: { turnstileSiteKey: string }) {
  const t = useAppCopy();
  const from = useSearchParams().get("from") ?? undefined;
  return <AuthPanel variant="login" kicker={t.auth.loginKicker} title={t.auth.loginTitle}
    asideLead={t.auth.loginLeadAside} heading={t.auth.loginHeading} lead={t.auth.loginLead}>
    <LoginForm from={from} turnstileSiteKey={turnstileSiteKey} />
  </AuthPanel>;
}

export function LoginContent({ turnstileSiteKey }: { turnstileSiteKey: string }) {
  return <Suspense><LoginInner turnstileSiteKey={turnstileSiteKey} /></Suspense>;
}
