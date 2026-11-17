"use client";

import { HardLink } from "@/components/landing/HardLink";
import { useSignedIn } from "@/components/landing/auth-hint";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const links = [
  { href: "/studio", label: "Studio" },
  { href: "/#fonctionnalites", label: "Fonctionnalités" },
  { href: "/#tarifs", label: "Tarifs" },
];

export function Navbar({ homeHref = "/merchant/dashboard" }: { homeHref?: string }) {
  const [open, setOpen] = useState(false);
  const signedIn = useSignedIn();
  const spaceLabel = homeHref.startsWith("/admin")
    ? "Admin"
    : homeHref.startsWith("/merchant")
      ? "Espace marchand"
      : "Studio";

  return (
    <header className="sticky top-0 z-50">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden backdrop-blur-xl"
        style={{
          background:
            "linear-gradient(180deg, rgba(225,29,72,0.22) 0%, rgba(10,0,2,0.78) 70%, rgba(10,0,2,0.88) 100%)",
        }}
      />
      <nav className="relative z-10 mx-auto grid h-14 max-w-[1120px] grid-cols-[auto_1fr_auto] items-center gap-3 px-5">
        <Link href="/" className="flex items-center gap-2 text-[15px] font-medium tracking-tight text-white">
          <span className="grid h-7 w-7 place-items-center rounded-md border border-[#E11D48]/40 bg-[#E11D48]/20 text-[11px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
            H
          </span>
          Hub
        </Link>
        <div className="hidden justify-center md:flex">
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 backdrop-blur-md">
            {links.map((l) => (
              <HardLink
                key={l.label}
                href={l.href}
                className="rounded-full px-3.5 py-1.5 text-[13px] text-white/60 transition hover:bg-white/[0.06] hover:text-white"
              >
                {l.label}
              </HardLink>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-end gap-3">
          <div className="hidden items-center gap-3 md:flex">
            {signedIn ? (
              <HardLink href={homeHref} className="btn-glass btn-glass-primary h-8 px-4 text-[13px] font-medium">
                <span>{spaceLabel}</span>
              </HardLink>
            ) : (
              <>
                <HardLink href="/login" className="text-[13px] text-white/70 hover:text-white">
                  Connexion
                </HardLink>
                <HardLink href="/signup" className="btn-glass btn-glass-primary h-8 px-4 text-[13px] font-medium">
                  <span>Essai gratuit</span>
                </HardLink>
              </>
            )}
          </div>
          <button type="button" className="p-2 text-white md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>
      {open ? (
        <div className="relative z-10 space-y-3 border-t border-white/10 px-5 py-4 md:hidden">
          {links.map((l) => (
            <HardLink key={l.label} href={l.href} className="block text-sm text-white/70">
              {l.label}
            </HardLink>
          ))}
          {signedIn ? (
            <HardLink href={homeHref} className="btn-glass btn-glass-primary h-10 w-full px-4 text-sm font-medium">
              <span>{spaceLabel}</span>
            </HardLink>
          ) : (
            <>
              <HardLink href="/login" className="block text-sm text-white">
                Connexion
              </HardLink>
              <HardLink href="/signup" className="btn-glass btn-glass-primary h-10 w-full px-4 text-sm font-medium">
                <span>Essai gratuit</span>
              </HardLink>
            </>
          )}
        </div>
      ) : null}
      <div className="relative h-px" aria-hidden>
        <div className="h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        <div className="absolute inset-x-0 top-0 mx-auto h-px w-1/2 bg-gradient-to-r from-transparent via-[#E11D48]/80 to-transparent" />
      </div>
    </header>
  );
}
