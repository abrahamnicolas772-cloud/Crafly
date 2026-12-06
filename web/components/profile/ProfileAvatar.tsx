"use client";

import { AVATAR_EVENT, readStoredAvatar } from "@/lib/avatar";
import type { Role } from "@/lib/mock-auth";
import { Building2 } from "lucide-react";
import { useEffect, useState } from "react";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? parts[0]?.[1] ?? ""}`;
  return letters.toUpperCase() || "?";
}

export function ProfileAvatar({
  email,
  name,
  role,
  src,
  size = 32,
}: {
  email: string;
  name: string;
  role?: Role;
  src?: string | null;
  size?: number;
}) {
  const [stored, setStored] = useState<string | null>(null);
  const enterprise = role === "merchant";

  useEffect(() => {
    function sync() {
      setStored(readStoredAvatar(email));
    }
    sync();
    window.addEventListener(AVATAR_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AVATAR_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [email]);

  const photo = src ?? stored;

  return (
    <span
      className="relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full border border-white/15 bg-[#22c55e]/10 text-[11px] font-semibold tracking-wide text-[#dcfce7] ring-2 ring-[#08100b]"
      style={{ width: size, height: size }}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="h-full w-full object-cover" />
      ) : enterprise ? (
        <Building2 className="h-[46%] w-[46%] text-white/90" aria-hidden />
      ) : (
        initials(name)
      )}
    </span>
  );
}
