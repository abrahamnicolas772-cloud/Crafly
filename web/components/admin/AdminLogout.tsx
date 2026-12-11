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
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-white/65 hover:border-[#22c55e]/25 hover:bg-[#22c55e]/10 hover:text-white"
      >
        <LogOut className="h-3.5 w-3.5" />
        {t.dash.logout}
      </button>
    </form>
  );
}
