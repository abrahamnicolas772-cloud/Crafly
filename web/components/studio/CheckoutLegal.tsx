"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { DEFAULT_MERCHANT_SETTINGS, merchantSettingsSchema } from "@/lib/settings-schema";
import { getTenantConfigAction } from "@/lib/tenant-config-actions";
import { useEffect, useState } from "react";

export function CheckoutLegal() {
  const t = useAppCopy();
  const [terms, setTerms] = useState("");
  const [privacy, setPrivacy] = useState("");

  useEffect(() => {
    let active = true;
    void getTenantConfigAction<unknown>("merchant_settings").then((result) => {
      if (!active) return;
      const parsed = merchantSettingsSchema.safeParse(result.data ?? DEFAULT_MERCHANT_SETTINGS);
      const settings = parsed.success ? parsed.data : DEFAULT_MERCHANT_SETTINGS;
      setTerms(settings.termsUrl);
      setPrivacy(settings.privacyUrl);
    });
    return () => { active = false; };
  }, []);

  if (!terms && !privacy) return null;
  return (
    <p className="mt-6 text-center text-xs text-[#59645d]/50">
      {t.checkout.legalPay}{" "}
      {terms ? (
        <a href={terms} className="underline" target="_blank" rel="noreferrer">
          {t.checkout.legalTerms}
        </a>
      ) : null}
      {terms && privacy ? t.checkout.legalAnd : null}
      {privacy ? (
        <a href={privacy} className="underline" target="_blank" rel="noreferrer">
          {t.checkout.legalPrivacy}
        </a>
      ) : null}
      .
    </p>
  );
}
