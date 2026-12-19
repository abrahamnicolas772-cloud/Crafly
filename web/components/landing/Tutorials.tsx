"use client";

import { useState } from "react";
import { BookOpen, ChevronDown, ImagePlus, Type, Download } from "lucide-react";
import { useLandingLocale } from "@/components/landing/LandingLocale";
import { HardLink } from "@/components/landing/HardLink";

export function Tutorials() {
  const { locale } = useLandingLocale();
  const fr = locale === "fr";
  const [active, setActive] = useState<number | null>(null);
  const lessons = [
    { Icon: ImagePlus, title: fr ? "Importer une image" : "Upload an image", body: fr ? "Ouvrez le Studio, choisissez un produit puis utilisez Uploads pour importer votre image. Vérifiez son placement sur l’aperçu." : "Open Studio, choose a product, then use Uploads to import your image. Check its placement in the preview." },
    { Icon: Type, title: fr ? "Ajouter du texte" : "Add text", body: fr ? "Sélectionnez Text, saisissez votre texte puis ajustez la police, la couleur et la position dans les propriétés." : "Select Text, enter your wording, then adjust the font, color and position in Properties." },
    { Icon: Download, title: fr ? "Préparer un export" : "Prepare an export", body: fr ? "Vérifiez le recto et le verso disponibles, puis sélectionnez Export. Les conditions de paiement s’affichent selon votre accès." : "Check the available front and back views, then select Export. Payment requirements appear according to your access." },
  ];
  return <section id="tutorials" className="scroll-mt-28 bg-[#031b12] px-5 py-20 text-white sm:py-24">
    <div className="mx-auto max-w-[1120px]">
      <div className="mb-10 text-center"><h2 className="text-4xl font-semibold tracking-tight">{fr ? "Tutoriels du Studio" : "Studio tutorials"}</h2><p className="mt-3 text-white/65">{fr ? "Apprenez les bases étape par étape." : "Learn the essentials step by step."}</p></div>
      <div className="grid items-start gap-4 md:grid-cols-3">{lessons.map(({ Icon, title, body }, i) => <article key={title} className="border border-[#4ade80]/20 bg-[#082719] p-5">
        <Icon className="mb-5 text-[#72e69b]" size={24} /><h3 className="text-xl">{title}</h3>
        <button type="button" aria-expanded={active === i} onClick={() => setActive(active === i ? null : i)} className="mt-4 flex items-center gap-2 text-sm text-[#a4efba]">{fr ? "Lire le guide" : "Read guide"}<ChevronDown size={15} /></button>
        {active === i && <p className="mt-3 text-sm leading-relaxed text-white/75">{body}</p>}
      </article>)}</div>
      <div className="mt-6 text-center"><HardLink href="/studio" className="inline-flex items-center gap-2 text-[#a4efba]"><BookOpen size={16} />{fr ? "Ouvrir le Studio" : "Open Studio"}</HardLink></div>
    </div>
  </section>;
}
