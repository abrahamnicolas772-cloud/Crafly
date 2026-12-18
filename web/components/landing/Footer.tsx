"use client";

import { useLandingCopy } from "@/components/landing/LandingLocale";
import { BrandLogo } from "@/components/brand/BrandLogo";
import Link from "next/link";
import { LanguageToggle } from "@/components/landing/LanguageToggle";

type FooterItem = { label: string; href: string };

function FooterColumn({ title, items }: { title: string; items: FooterItem[] }) {
  return (
    <div>
      <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">{title}</p>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.label}>
            <Link href={item.href} className="text-[13px] text-white/40 transition hover:text-white/80">{item.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Footer() {
  const t = useLandingCopy();
  const productItems = t.footer.productItems;
  const resourceItems = t.footer.resourceItems;
  const companyItems = t.footer.companyItems;

  return (
    <footer className="relative w-full bg-[#031b12] pb-8 pt-12 sm:pt-16">
      <div className="w-full px-5 sm:px-8 lg:px-12">
        <div className="relative isolate overflow-hidden bg-[#031b12] px-7 py-9 sm:px-10 sm:py-11">
        <div aria-hidden className="pointer-events-none absolute inset-0 z-0 opacity-25 [background:radial-gradient(circle_at_12%_0%,rgba(34,197,94,.55),transparent_32%),linear-gradient(135deg,transparent_45%,rgba(1,25,18,.5)_45%,transparent_70%)]" />
        <div className="relative z-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1fr_1fr] lg:gap-8">
          <div>
            <p className="mb-4 text-sm font-medium text-white/85">{t.footer.stayInTouch}</p>
            <Link href="/#contact" className="text-[13px] text-white/55 transition hover:text-white">{t.nav.contact} ↗</Link>
            <div className="mt-5"><LanguageToggle /></div>
          </div>
          <FooterColumn title={t.footer.product} items={[
            { label: productItems[0], href: "/#fonctionnalites" },
            { label: productItems[1], href: "/#tarifs" },
            { label: productItems[2], href: "/merchant/dashboard" },
            { label: productItems[3], href: "/signup" },
          ]} />
          <FooterColumn title={t.footer.resources} items={[
            { label: resourceItems[0], href: "/#docs" },
            { label: resourceItems[1], href: "/demo" },
            { label: resourceItems[2], href: "/#faq" },
            { label: resourceItems[3], href: "/#tarifs" },
          ]} />
          <FooterColumn title={t.footer.channels} items={[
            { label: "Shopify", href: "/#canaux" },
            { label: "TikTok Shop", href: "/#canaux" },
            { label: "Walmart", href: "/#canaux" },
          ]} />
          <FooterColumn title={t.footer.company} items={[
            { label: companyItems[0], href: "/#contact" },
            { label: companyItems[1], href: "/cookies" },
          ]} />
        </div>

        <div id="legal" className="relative z-10 mt-10 flex flex-col gap-3 border-t border-white/[0.10] pt-6 text-[11px] text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/" className="inline-flex items-center" aria-label="CustomifyPro"><BrandLogo heightClass="h-7" className="max-w-[190px]" /></Link>
            <span>{t.footer.copyright}</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/cookies" className="transition hover:text-white/80">{t.footer.companyItems[1]}</Link>
            <Link href="/privacy" className="transition hover:text-white/80">Privacy</Link>
            <Link href="/terms" className="transition hover:text-white/80">{t.footer.terms}</Link>
            <Link href="/data-deletion" className="transition hover:text-white/80">Data deletion</Link>
            <Link href="/security" className="transition hover:text-white/80">Security</Link>
            <a href="https://nicolabs.space" target="_blank" rel="noreferrer" className="transition hover:text-white/70">{t.footer.developed} · NicoLabs</a>
          </div>
        </div>
        </div>
      </div>
    </footer>
  );
}
