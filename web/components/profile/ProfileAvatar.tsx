"use client";

import { AVATAR_EVENT, readStoredAvatar } from "@/lib/avatar";
import type { Role } from "@/lib/mock-auth";
import { Building2 } from "lucide-react";
import { useEffect, useState } from "react";

const PERSON_PHOTOS: Record<string, string> = {
  "acheteur@test.local": "/brand/trust/01.jpg",
  "admin1@hub.local": "/brand/trust/02.jpg",
  "admin2@hub.local": "/brand/trust/04.jpg",
};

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

  const photo = src ?? stored ?? (!enterprise ? PERSON_PHOTOS[email.toLowerCase()] ?? null : null);

  return (
    <span
      className="relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full border border-white/15 bg-[#E11D48]/20 text-[11px] font-semibold tracking-wide text-white ring-2 ring-[#0a0002]"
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
