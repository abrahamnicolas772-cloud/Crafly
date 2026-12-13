import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";

export type LegalSection = { title: string; body: string };

export function LegalPage({ eyebrow, title, intro, sections, notice }: {
  eyebrow: string; title: string; intro: string; sections: LegalSection[]; notice?: string;
}) {
  return (
    <main className="min-h-screen bg-[#070b08] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/" aria-label="CustomifyPro home"><BrandLogo heightClass="h-8" className="max-w-[200px]" /></Link>
        <header className="mt-16 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-[#63e890]">{eyebrow}</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-5 text-base leading-7 text-white/65">{intro}</p>
        </header>
        {notice && <p className="mt-8 rounded-xl border border-amber-200/20 bg-amber-200/[.06] p-4 text-sm leading-6 text-amber-100/80">{notice}</p>}
        <div className="mt-10 space-y-4 pb-16">
          {sections.map((section) => <section key={section.title} className="rounded-2xl border border-white/10 bg-white/[.035] p-5 sm:p-7">
            <h2 className="text-lg font-semibold">{section.title}</h2>
            <p className="mt-3 text-sm leading-7 text-white/60">{section.body}</p>
          </section>)}
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 py-6 text-sm text-white/50">
          <Link href="/privacy" className="hover:text-white">Privacy</Link><Link href="/terms" className="hover:text-white">Terms</Link><Link href="/data-deletion" className="hover:text-white">Data deletion</Link><Link href="/security" className="hover:text-white">Security</Link><Link href="/#contact" className="hover:text-white">Contact</Link>
        </nav>
      </div>
    </main>
  );
}
