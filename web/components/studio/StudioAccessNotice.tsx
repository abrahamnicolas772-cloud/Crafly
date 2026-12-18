"use client";
import { useEffect, useState, type ReactNode } from "react";
import { getStudioAccess } from "@/lib/studio-access";

export function StudioAccessNotice({ children }: { children: ReactNode }) {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => { void getStudioAccess().then(setAllowed); }, []);
  return <div className={`relative h-full min-h-0 ${allowed ? "" : "studio-protected"}`} data-preview-access={allowed ? "paid" : "free"}>
    {children}
    <style jsx global>{`
      @media print {
        body:has(.studio-protected), body:has(.studio-protected) * { visibility: hidden !important; }
        html:has(.studio-protected), body:has(.studio-protected) { background: white !important; }
      }
    `}</style>
  </div>;
}
