"use client";

import { AuthPanel } from "@/components/auth-panel";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { ResetForm } from "@/components/reset-form";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function ResetInner() {
  const t = useAppCopy();
  const token = useSearchParams().get("token");
  return (
    <AuthPanel
      kicker={t.auth.resetKicker}
      title={t.auth.resetTitle}
      asideLead={t.auth.resetLeadAside}
      heading={t.auth.resetHeading}
      lead={t.auth.resetLead}
    >
      {token ? (
        <ResetForm token={token} />
      ) : (
        <p className="text-sm text-white/50">
          {t.auth.invalidLink}{" "}
          <Link href="/forgot" className="text-white/80 hover:text-white">
            {t.auth.restart}
          </Link>
        </p>
      )}
    </AuthPanel>
  );
}

export default function ResetPage() {
  return (
    <Suspense>
      <ResetInner />
    </Suspense>
  );
}
