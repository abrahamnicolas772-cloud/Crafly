"use client";
import { useEffect, useState, type ReactNode } from "react";
import { getStudioAccess } from "@/lib/studio-access";

export function StudioAccessNotice({ children }: { children: ReactNode }) {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => { void getStudioAccess().then(setAllowed); }, []);
  return <div className={`relative h-full min-h-0 ${allowed ? "" : "studio-protected"}`} data-preview-access={allowed ? "paid" : "free"}>
    {!allowed && <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden select-none" aria-hidden>
      <div className="absolute inset-0 grid grid-cols-3 place-items-center opacity-40">
        {Array.from({ length: 18 }, (_, i) => <span key={i} className="-rotate-30 whitespace-nowrap text-xs font-bold tracking-widest text-emerald-900">CUSTOMIFYPRO · PREVIEW</span>)}
      </div>
    </div>}
    {children}
    <style jsx global>{`
      @media print {
        body:has(.studio-protected), body:has(.studio-protected) * { visibility: hidden !important; }
        html:has(.studio-protected), body:has(.studio-protected) { background: white !important; }
      }
    `}</style>
  </div>;
}
