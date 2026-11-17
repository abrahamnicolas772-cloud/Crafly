"use client";

import { AuthPanel } from "@/components/auth-panel";
import { ForgotForm } from "@/components/forgot-form";
import { useAppCopy } from "@/components/landing/LandingLocale";

export default function ForgotPage() {
  const t = useAppCopy();
  return (
    <AuthPanel
      kicker={t.auth.forgotKicker}
      title={t.auth.forgotTitle}
      asideLead={t.auth.forgotLeadAside}
      heading={t.auth.forgotHeading}
      lead={t.auth.forgotLead}
    >
      <ForgotForm />
    </AuthPanel>
  );
}
