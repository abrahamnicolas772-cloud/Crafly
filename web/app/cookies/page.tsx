"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { useLandingCopy } from "@/components/landing/LandingLocale";
import Link from "next/link";

function CookiesContent() {
  const t = useLandingCopy();
  const rows = [
    { name: t.cookies.sessionName, body: t.cookies.sessionBody },
    { name: t.cookies.langName, body: t.cookies.langBody },
    { name: t.cookies.choiceName, body: t.cookies.choiceBody },
  ];

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#0a0002] text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 50% 40% at 50% 0%, rgba(225,29,72,0.22), transparent 55%)",
        }}
      />
      <div className="relative mx-auto max-w-[720px] px-5 py-8">
        <Link href="/" className="inline-flex items-center" aria-label="CustomifyPro">
          <BrandLogo heightClass="h-8" />
        </Link>
        <h1 className="font-poppins mt-12 text-[2rem] font-bold tracking-tight">{t.cookies.pageTitle}</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-white/55">{t.cookies.pageBody}</p>
        <ul className="mt-10 space-y-4">
          {rows.map((row) => (
            <li
              key={row.name}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl"
            >
              <p className="font-poppins text-[15px] font-semibold text-white">{row.name}</p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-white/50">{row.body}</p>
            </li>
          ))}
        </ul>
        <Link href="/" className="mt-10 inline-block text-[14px] text-white/50 transition hover:text-white">
          ← {t.cookies.back}
        </Link>
      </div>
    </main>
  );
}

export default function CookiesPage() {
  return <CookiesContent />;
}
