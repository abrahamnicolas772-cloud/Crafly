"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { loadAdminSettings } from "@/lib/tenant-config";
import { useEffect, useState } from "react";

export function MaintenanceBanner() {
  const [visible, setVisible] = useState(false);
  const [support, setSupport] = useState("");
  const t = useAppCopy();

  useEffect(() => {
    const settings = loadAdminSettings();
    setVisible(settings.maintenanceMode);
    setSupport(settings.supportEmail);
  }, []);

  if (!visible) return null;
  return (
    <p className="border-b border-amber-500/30 bg-amber-500/15 px-4 py-2 text-center text-xs text-amber-100">
      {t.maintenance(support)}
    </p>
  );
}
