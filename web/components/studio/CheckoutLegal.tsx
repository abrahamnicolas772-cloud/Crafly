"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { loadMerchantSettings } from "@/lib/tenant-config";
import { useEffect, useState } from "react";

export function CheckoutLegal() {
  const t = useAppCopy();
  const [terms, setTerms] = useState("");
  const [privacy, setPrivacy] = useState("");

  useEffect(() => {
    const settings = loadMerchantSettings();
    setTerms(settings.termsUrl);
    setPrivacy(settings.privacyUrl);
  }, []);

  if (!terms && !privacy) return null;
  return (
    <p className="mt-6 text-center text-xs text-white/40">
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
