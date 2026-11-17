"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { logoutAction } from "@/lib/actions";
import { LogOut } from "lucide-react";

export function AdminLogout() {
  const t = useAppCopy();
  return (
    <form action={logoutAction} className="mt-3">
      <button
        type="submit"
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-amber-100/70 hover:bg-white/[0.08]"
      >
        <LogOut className="h-3.5 w-3.5" />
        {t.dash.logout}
      </button>
    </form>
  );
}
