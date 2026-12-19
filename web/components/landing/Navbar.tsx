"use client";

import { HardLink } from "@/components/landing/HardLink";
import { LanguageToggle } from "@/components/landing/LanguageToggle";
import { useLandingCopy, useLandingLocale } from "@/components/landing/LandingLocale";
import { useSignedIn } from "@/components/landing/auth-hint";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { NavbarProfileMenu } from "@/components/profile/NavbarProfileMenu";
import type { SessionUser } from "@/lib/mock-auth";
import { ArrowUpRight, Bell, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function Navbar({
  homeHref = "/merchant/dashboard",
  user = null,
}: {
  homeHref?: string;
  user?: SessionUser | null;
}) {
  const [open, setOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const signedIn = useSignedIn();
  const t = useLandingCopy();
  const { locale } = useLandingLocale();
  const links = [
    { href: "/", label: t.nav.home },
    { href: "/#fonctionnalites", label: t.nav.features },
    { href: "/studio", label: t.nav.studio },
    { href: "/#tutorials", label: locale === "fr" ? "Tutoriels" : "Tutorials" },
    { href: "/pricing", label: t.nav.pricing },
    { href: "/#docs", label: t.nav.blog },
    { href: "/#contact", label: t.nav.contact },
  ];
  const spaceLabel = homeHref.startsWith("/admin")
    ? t.nav.admin
    : homeHref.startsWith("/merchant")
      ? t.nav.merchant
      : homeHref.startsWith("/client")
        ? t.nav.client
        : t.nav.studio;

  const closeMenu = () => setOpen(false);
  const searchResults = links.filter((link) => link.label.toLowerCase().includes(searchQuery.trim().toLowerCase()));

  return (
    <header className="sticky top-0 z-50 border-b border-[#72e69b]/15 bg-[#031b12] backdrop-blur-xl">
      <div className="coupon-bar border-b border-[#72e69b]/15 bg-[#0b3926] py-1.5">
        <div className="coupon-track">
          {[0, 1].map((copy) => (
            <div key={copy} className="coupon-group" aria-hidden={copy === 1 ? true : undefined}>
              {Array.from({ length: 32 }, (_, index) => (
                <a key={index} href="/signup" tabIndex={copy === 1 || index > 0 ? -1 : undefined} className="coupon-ticket">
                  {locale === "fr" ? "Profitez-en" : "Get yours"}<ArrowUpRight size={12} />
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-px w-[min(72%,760px)] -translate-x-1/2 bg-gradient-to-r from-transparent via-[#4ade80]/20 to-transparent" />
      </div>

      <nav className="relative mx-auto flex h-[72px] max-w-[1600px] items-center justify-between gap-4 px-3.5 sm:px-7 lg:gap-6 lg:px-10">
        <div className="flex shrink-0 items-center xl:translate-x-4">
          <Link href="/" onClick={closeMenu} className="group flex w-fit shrink-0 items-center py-1 pr-1" aria-label="CustomifyPro home">
            <BrandLogo heightClass="h-10 sm:h-12" className="max-w-[190px] transition-opacity group-hover:opacity-90" />
          </Link>
          <div
            className="relative ml-6 hidden w-[150px] shrink-0 xl:block 2xl:ml-8 2xl:w-[175px]"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setSearchOpen(false);
            }}
          >
            <div className={`group flex h-8 items-center gap-1.5 rounded-full border pl-2.5 pr-0.5 transition ${searchOpen ? "border-[#4ade80]/35 bg-[#102017]/60" : "border-[#a6efbc]/15 bg-white/[0.035] hover:border-[#a6efbc]/25"}`}>
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(event) => { if (event.key === "Escape") { setSearchOpen(false); event.currentTarget.blur(); } if (event.key === "Enter" && searchQuery.trim() && searchResults[0]) window.location.assign(searchResults[0].href); }}
                placeholder={t.nav.search}
                aria-label={t.nav.search}
                aria-controls="navbar-search-results"
                className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-white/35"
              />
              <button type="button" onClick={() => { if (searchQuery.trim() && searchResults[0]) window.location.assign(searchResults[0].href); else setSearchOpen(true); }} className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#0b3926] text-[#72e69b] transition hover:bg-[#145438] hover:text-[#83f8b2] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#51e58e]" aria-label={t.nav.search}>
                <Search size={13} strokeWidth={1.6} />
              </button>
            </div>
            {searchOpen ? (
              <div id="navbar-search-results" className="absolute left-0 top-[calc(100%+10px)] z-50 w-[min(310px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-white/[0.1] bg-[#0c100e]/[0.98] p-1.5 shadow-[0_22px_60px_rgba(0,0,0,0.55)] backdrop-blur-2xl">
                <p className="px-2.5 pb-1 pt-1.5 text-[9px] font-semibold uppercase tracking-[0.15em] text-white/35">{t.nav.pages}</p>
                {searchResults.length ? searchResults.map((link) => (
                  <HardLink key={link.href} href={link.href} onClick={() => setSearchOpen(false)} className="block rounded-lg px-2.5 py-2 text-[15px] text-white/65 transition hover:bg-white/[0.06] hover:text-white">
                    {link.label}
                  </HardLink>
                )) : <p className="px-2.5 py-2 text-[15px] text-white/40">{t.nav.search}: “{searchQuery}”</p>}
              </div>
            ) : null}
          </div>
        </div>

        <div className="hidden min-w-0 xl:flex xl:translate-x-3">
          <div className="flex items-center gap-4 xl:gap-5 2xl:gap-6">
            {links.map((link) => (
              <HardLink
                key={link.href}
                href={link.href}
                className="relative py-2 text-[15px] font-normal text-white/85 transition duration-200 after:absolute after:inset-x-0 after:-bottom-[3px] after:h-px after:origin-left after:scale-x-0 after:bg-[#4ade80] after:transition-transform hover:text-white hover:after:scale-x-100"
              >
                {link.label}
              </HardLink>
            ))}
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3 xl:ml-6 2xl:ml-8 xl:-translate-x-4">
          <div className="relative" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setNotificationsOpen(false); }}>
            <button type="button" aria-label={locale === "fr" ? "Notifications" : "Notifications"} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(!notificationsOpen)} onKeyDown={(event) => { if (event.key === "Escape") setNotificationsOpen(false); }} className="grid h-9 w-9 place-items-center text-[#a4dcb6] transition hover:text-[#83f8b2]">
              <Bell size={18} strokeWidth={1.7} />
            </button>
            {notificationsOpen && <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-white/10 bg-[#0b2418] p-4 text-sm text-white/80 shadow-xl">{locale === "fr" ? "Aucune notification." : "No notifications yet."}</div>}
          </div>
          <span className="hidden items-center px-1 sm:inline-flex"><LanguageToggle /></span>
          <button
            type="button"
            className={`grid h-9 w-9 place-items-center rounded-lg transition xl:hidden ${searchOpen ? "bg-[#22c55e]/[0.08] text-[#86efac]" : "text-white/55 hover:bg-white/[0.05] hover:text-white"}`}
            onClick={() => { setSearchOpen((value) => !value); setOpen(false); }}
            aria-label={t.nav.search}
            aria-expanded={searchOpen}
            aria-controls="navbar-search"
          >
            {searchOpen ? <X size={16} strokeWidth={1.8} /> : <Search size={16} strokeWidth={1.8} />}
          </button>
          {user ? <>
            <NavbarProfileMenu user={user} homeHref={homeHref} spaceLabel={spaceLabel} />
            <HardLink href={homeHref} className="landing-cta hidden h-9 items-center gap-1.5 rounded-lg px-3.5 text-[15px] font-semibold sm:inline-flex">{spaceLabel}<ArrowUpRight size={13} /></HardLink>
          </> : <div className="flex items-center gap-2 sm:gap-4">
            {user && signedIn ? (
              <HardLink href={homeHref} className="landing-cta inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[15px] font-semibold">
                <span>{spaceLabel}</span><ArrowUpRight size={13} />
              </HardLink>
            ) : (
              <>
                <HardLink href="/login" className="text-[15px] font-medium text-white/55 transition hover:text-white">{t.nav.login}</HardLink>
                <HardLink href="/signup" className="landing-cta inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-[15px] font-semibold">
                  <span>{t.nav.signup}</span><ArrowUpRight size={13} />
                </HardLink>
              </>
            )}
          </div>}

          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-lg text-white/65 transition hover:bg-white/[0.05] hover:text-white xl:hidden"
            onClick={() => { setOpen((value) => !value); setSearchOpen(false); }}
            aria-label={t.nav.menu}
            aria-expanded={open}
            aria-controls="mobile-navigation"
          >
            {open ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </nav>

      {searchOpen ? (
        <div id="navbar-search" className="absolute right-4 top-[calc(100%+10px)] z-30 w-[min(390px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0c0f0d]/95 shadow-[0_24px_70px_rgba(0,0,0,0.55)] backdrop-blur-2xl sm:right-8 xl:hidden">
          <div className="flex items-center gap-2.5 border-b border-white/[0.07] px-4">
            <Search size={15} className="shrink-0 text-[#4ade80]" />
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Escape") setSearchOpen(false); if (event.key === "Enter" && searchQuery.trim() && searchResults[0]) window.location.assign(searchResults[0].href); }}
              placeholder={t.nav.search}
              aria-label={t.nav.search}
              className="h-12 min-w-0 flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-white/35"
            />
            <button type="button" onClick={() => { if (searchQuery.trim() && searchResults[0]) window.location.assign(searchResults[0].href); else setSearchOpen(true); }} className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[#a4dcb6] hover:bg-[#51e58e]/15 hover:text-[#83f8b2]" aria-label={t.nav.search}><Search size={14} strokeWidth={1.6} /></button>
          </div>
          <div className="p-1.5">
            <p className="px-2.5 pb-1 pt-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-white/30">{t.nav.pages}</p>
            {searchResults.length ? searchResults.map((link) => (
              <HardLink key={link.href} href={link.href} onClick={() => setSearchOpen(false)} className="block px-2.5 py-2 text-[12px] text-white/60 transition hover:bg-white/[0.05] hover:text-white">
                {link.label}
              </HardLink>
            )) : <p className="px-2.5 py-3 text-[12px] text-white/35">{t.nav.search}: “{searchQuery}”</p>}
          </div>
        </div>
      ) : null}

      {open ? (
        <div id="mobile-navigation" className="border-t border-white/[0.07] bg-[#031b12]/95 px-4 pb-6 pt-4 shadow-[0_20px_40px_rgba(0,0,0,0.3)] backdrop-blur-2xl xl:hidden">
          <div className="mx-auto max-w-[680px]">
            <div className="mb-3 flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2">
              <span className="text-[15px] font-medium uppercase tracking-[0.12em] text-white/40">{locale === "fr" ? "Langue" : "Language"}</span>
              <LanguageToggle />
            </div>
            <div className="grid gap-1">
              {links.map((link, index) => (
                <HardLink
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  className="flex items-center justify-between border-b border-white/[0.05] px-2 py-3 text-[13px] font-medium text-white/65 transition hover:text-white"
                >
                  <span>{link.label}</span><span className="text-[15px] text-white/25">0{index + 1}</span>
                </HardLink>
              ))}
            </div>
            <div className="mt-3 border-t border-white/[0.07] pt-4 sm:hidden">
              {signedIn ? (
                <HardLink href={homeHref} onClick={closeMenu} className="landing-cta flex h-10 items-center justify-center gap-2 rounded-md text-[13px] font-semibold">
                  <span>{spaceLabel}</span><ArrowUpRight size={14} />
                </HardLink>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <HardLink href="/login" onClick={closeMenu} className="flex h-10 items-center justify-center border border-white/10 text-[12px] font-medium text-white/75">{t.nav.login}</HardLink>
                  <HardLink href="/signup" onClick={closeMenu} className="landing-cta flex h-10 items-center justify-center gap-1 rounded-md text-[12px] font-semibold"><span>{t.nav.signup}</span><ArrowUpRight size={13} /></HardLink>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
