"use client";

import { FadeIn } from "@/components/landing/motion";
import { useLandingCopy } from "@/components/landing/LandingLocale";
import { SectionWash } from "@/components/landing/SectionWash";
import { Check, Clock, FileText, Image as ImageIcon, Type } from "lucide-react";

type VisualKind = "preview" | "channels" | "file";

export function Features() {
  const t = useLandingCopy();
  const items: { kicker: string; title: string; body: string; visual: VisualKind }[] = [
    { kicker: t.features.widgetKicker, title: t.features.widgetTitle, body: t.features.widgetBody, visual: "preview" },
    { kicker: t.features.channelsKicker, title: t.features.channelsTitle, body: t.features.channelsBody, visual: "channels" },
    { kicker: t.features.fileKicker, title: t.features.fileTitle, body: t.features.fileBody, visual: "file" },
  ];
  return (
    <section id="fonctionnalites" className="relative scroll-mt-20 overflow-hidden py-20 sm:py-24 lg:py-28">
      <SectionWash intensity={0.05} at="18% 40%" />
      <div className="relative mx-auto max-w-[1120px] px-5 sm:px-8">
        <FadeIn className="mx-auto mb-10 max-w-[560px] text-center sm:mb-12">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#4ade80]">{t.features.kicker}</p>
          <h2 className="font-poppins text-[1.85rem] font-semibold leading-tight tracking-[-0.04em] text-white sm:text-[2.35rem]">
            {t.features.title}
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[12px] leading-relaxed text-white/45 sm:text-[13px]">{t.features.channelsBody}</p>
        </FadeIn>

        <div className="mb-3 grid gap-3 md:grid-cols-2">
          <FadeIn className="h-full">
            <article className="relative flex min-h-[220px] h-full flex-col justify-between overflow-hidden border border-[#44e789]/25 bg-[#07552f] p-6 sm:min-h-[250px] sm:p-8">
              <div aria-hidden className="absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.14) 1px, transparent 1px),linear-gradient(90deg,rgba(255,255,255,.14) 1px,transparent 1px)", backgroundSize: "40px 40px", maskImage: "linear-gradient(120deg,black,transparent 80%)" }} />
              <span className="relative w-fit rounded-full border border-white/15 bg-black/15 px-2.5 py-1 text-[9px] font-medium text-white/80">{t.features.widgetKicker}</span>
              <div className="relative mt-8 max-w-[400px]">
                <h3 className="text-[1.4rem] font-semibold leading-tight tracking-[-0.035em] text-white sm:text-[1.7rem]">{t.features.widgetTitle}</h3>
                <p className="mt-2 max-w-sm text-[11px] leading-relaxed text-white/65 sm:text-[12px]">{t.features.widgetBody}</p>
              </div>
            </article>
          </FadeIn>
          <FadeIn delay={0.04} className="h-full">
            <article className="relative flex min-h-[220px] h-full flex-col justify-end overflow-hidden border border-white/[0.08] bg-[#151515] p-5 sm:min-h-[250px] sm:p-7" style={{ backgroundImage: "linear-gradient(0deg,rgba(5,7,6,.88),rgba(5,7,6,.04) 82%),url('/brand/steps-bg.jpg')", backgroundSize: "cover", backgroundPosition: "center" }}>
              <span className="mb-2 w-fit rounded-full border border-white/15 bg-black/35 px-2.5 py-1 text-[9px] text-white/75 backdrop-blur">{t.features.fileKicker}</span>
              <h3 className="text-lg font-semibold tracking-tight text-white sm:text-xl">{t.features.fileTitle}</h3>
            </article>
          </FadeIn>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => (
            <FadeIn key={item.title} delay={i * 0.04}>
              <article className="group flex h-full flex-col overflow-hidden border border-white/[0.1] bg-[linear-gradient(180deg,#0d1410_0%,#090f0c_100%)] text-left shadow-[0_18px_60px_rgba(0,0,0,0.22)] transition duration-300 hover:-translate-y-1 hover:border-[#4ade80]/25">
                <FeatureVisual kind={item.visual} />
                <div className="flex flex-1 flex-col px-5 pb-6 pt-5">
                  <p className="mb-2 text-[10px] uppercase tracking-[0.18em] text-[#4ade80]">{item.kicker}</p>
                  <h3 className="mb-2 font-poppins text-lg font-medium text-white">{item.title}</h3>
                  <p className="text-[14px] leading-relaxed text-white/45">{item.body}</p>
                </div>
              </article>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureVisual({ kind }: { kind: VisualKind }) {
  if (kind === "preview") return <PreviewMock />;
  if (kind === "channels") return <ChannelsMock />;
  return <FileMock />;
}

function PreviewMock() {
  const t = useLandingCopy();
  return (
    <div className="relative h-[210px] overflow-hidden bg-[#0c0c0e]">
      <div className="absolute inset-0 grid grid-cols-[1.1fr_0.9fr]">
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/products/necklace.jpg" alt="" className="h-full w-full object-cover object-center" />
        </div>
        <div className="flex flex-col justify-between border-l border-white/[0.06] bg-[#111114] p-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-white/35">{t.features.livePreview}</p>
          <div className="space-y-2">
            <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-1.5">
              <ImageIcon className="h-3 w-3 text-white/40" />
              <span className="text-[11px] text-white/70">photo.jpg</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-1.5">
              <Type className="h-3 w-3 text-white/40" />
              <span className="text-[11px] text-white/70">Script · Emma</span>
            </div>
          </div>
          <div className="h-7 rounded-full bg-[#22c55e]/90 text-center text-[10px] font-semibold leading-7 text-[#04120a]">
            Ajouter
          </div>
        </div>
      </div>
    </div>
  );
}

function ChannelsMock() {
  const t = useLandingCopy();
  const rows = [
    { name: "Shopify", src: "/logos/shopify.svg", status: t.features.connected, ready: true },
    { name: "TikTok Shop", src: "/logos/tiktok.svg", status: t.features.connected, ready: true },
    { name: "Walmart", src: "/logos/walmart.svg", status: t.features.pending, ready: false },
  ];
  return (
    <div className="flex h-[210px] flex-col justify-center gap-2 bg-[#0c0c0e] px-4">
      {rows.map((channel) => (
        <div
          key={channel.name}
          className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.035] px-3 py-2.5"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={channel.src} alt="" className="h-6 w-6 invert" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] text-white/85">{channel.name}</p>
            <p className="text-[10px] text-white/35">{channel.ready ? t.features.sync : t.features.auth}</p>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${
              channel.ready ? "bg-[#22c55e]/15 text-[#4ade80]" : "bg-white/[0.06] text-white/40"
            }`}
          >
            {channel.ready ? <Check className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
            {channel.status}
          </span>
        </div>
      ))}
    </div>
  );
}

function FileMock() {
  const t = useLandingCopy();
  return (
    <div className="relative flex h-[210px] items-center justify-center bg-[#0c0c0e] px-5">
      <div className="relative w-full max-w-[220px]">
        <div className="absolute -top-2 left-3 right-3 h-full rounded-lg border border-white/[0.05] bg-white/[0.04]" />
        <div className="relative rounded-xl border border-white/[0.1] bg-[#161618] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.35)]">
          <div className="mb-3 flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#22c55e]/15 text-[#4ade80]">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[12px] text-white/80">{t.features.fileName}</p>
              <p className="text-[10px] text-white/35">{t.features.exportLabel}</p>
            </div>
          </div>
          <p className="text-[13px] font-medium text-white">{t.features.ready}</p>
          <div className="mt-3 flex gap-1.5">
            <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-white/55">{t.features.png}</span>
            <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-white/55">{t.features.pdf}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
