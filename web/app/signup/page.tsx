"use client";

import { AuthPanel } from "@/components/auth-panel";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { SignupForm } from "@/components/signup-form";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function SignupInner() {
  const t = useAppCopy();
  const from = useSearchParams().get("from") ?? undefined;
  return (
    <AuthPanel
      kicker={t.auth.signupKicker}
      title={t.auth.signupTitle}
      asideLead={t.auth.signupLeadAside}
      heading={t.auth.signupHeading}
      lead={t.auth.signupLead}
    >
      <SignupForm from={from} />
    </AuthPanel>
  );
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupInner />
    </Suspense>
  );
}
