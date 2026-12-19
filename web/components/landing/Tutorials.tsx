"use client";

import { Youtube, ArrowUpRight, ImagePlus, Type, Download } from "lucide-react";
import { useLandingLocale } from "@/components/landing/LandingLocale";

export function Tutorials() {
  const { locale } = useLandingLocale();
  const fr = locale === "fr";
  const lessons = [
    { Icon: ImagePlus, title: fr ? "Importer une image" : "Upload an image", query: "product personalization studio upload image tutorial" },
    { Icon: Type, title: fr ? "Ajouter du texte" : "Add text", query: "product personalization studio typography tutorial" },
    { Icon: Download, title: fr ? "Préparer un export" : "Prepare an export", query: "product design export print ready file tutorial" },
  ];
  return <section id="tutorials" className="scroll-mt-28 bg-[#031b12] px-5 py-20 text-white sm:py-24">
    <div className="mx-auto max-w-[1120px]">
      <div className="mb-10 text-center"><h2 className="text-4xl font-semibold tracking-tight">{fr ? "Tutoriels du Studio" : "Studio tutorials"}</h2><p className="mt-3 text-white/65">{fr ? "Explorez des tutoriels vidéo sur YouTube." : "Explore video tutorials on YouTube."}</p></div>
      <div className="grid gap-5 md:grid-cols-3">{lessons.map(({ Icon, title, query }, i) => <a key={title} href={"https://www.youtube.com/results?search_query=" + encodeURIComponent(query)} target="_blank" rel="noopener noreferrer" className="group overflow-hidden rounded-2xl border border-[#4ade80]/20 bg-[#082719] transition hover:border-[#72e69b]/60">
        <div className="flex h-32 items-center justify-between bg-gradient-to-br from-[#145438] to-[#031b12] px-6"><Icon size={36} className="text-[#72e69b]" /><span className="text-xs text-white/45">0{i + 1}</span></div>
        <div className="p-5"><h3 className="text-xl">{title}</h3><span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-2 text-sm text-[#a4efba]"><Youtube size={17} />{fr ? "Chercher sur YouTube" : "Search on YouTube"}<ArrowUpRight size={14} /></span></div>
      </a>)}</div>
    </div>
  </section>;
}
