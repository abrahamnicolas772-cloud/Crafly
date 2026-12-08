"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { getPlatformStatusAction } from "@/lib/admin-actions";
import { useEffect, useState } from "react";

export function MaintenanceBanner() {
  const [visible, setVisible] = useState(false);
  const [support, setSupport] = useState("");
  const t = useAppCopy();

  useEffect(() => {
    let active = true;
    void getPlatformStatusAction().then(({ data }) => {
      if (!active) return;
      setVisible(data.maintenanceMode);
      setSupport(data.supportEmail);
    });
    return () => { active = false; };
  }, []);

  if (!visible) return null;
  return (
    <p className="border-b border-amber-500/30 bg-amber-500/15 px-4 py-2 text-center text-xs text-amber-100">
      {t.maintenance(support)}
    </p>
  );
}
