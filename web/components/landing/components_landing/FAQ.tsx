"use client";

import { FadeIn } from "@/components/landing/motion";
import { SectionWash } from "@/components/landing/SectionWash";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

const questions = [
  {
    q: "Le widget fonctionne-t-il sur Shopify ?",
    a: "Oui. Un script IIFE de moins de 50 ko gzip. Il s’affiche sur la fiche produit, capture photo, police et texte, puis envoie le tout à l’API.",
  },
  {
    q: "Comment arrivent les commandes TikTok Shop et Walmart ?",
    a: "Via Open API et webhooks. Chaque commande est rattachée à votre espace, avec les options de personnalisation déjà attachées.",
  },
  {
    q: "Puis-je changer de plan plus tard ?",
    a: "À tout moment. Starter pour Shopify seul, Pro pour les trois canaux, Scale pour un volume illimité.",
  },
  {
    q: "Où sont stockées les photos clients ?",
    a: "Sur votre espace : disque en local, S3 ou Cloudinary en production. Les fichiers restent liés à la commande.",
  },
  {
    q: "Y a-t-il un essai gratuit ?",
    a: "Oui. Créez un compte, connectez un canal, testez le widget. Vous ne payez que lorsque vous scalez.",
  },
];

export function FAQ() {
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" className="relative overflow-hidden py-20 lg:py-28">
      <SectionWash intensity={0.2} at="50% 42%" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-1/2 h-[70%] -translate-y-1/2"
        style={{
          background:
            "radial-gradient(ellipse 55% 70% at 50% 50%, rgba(225,29,72,0.22), transparent 72%)",
        }}
      />
      <div className="relative mx-auto max-w-[760px] px-5 text-center">
        <FadeIn className="mb-10">
          <h2 className="text-[2rem] font-normal tracking-tight text-white sm:text-[2.5rem]">Questions fréquentes</h2>
        </FadeIn>
        <FadeIn>
          <div
            className="overflow-hidden rounded-2xl border border-[#E11D48]/25 divide-y divide-white/[0.07] text-left"
            style={{
              background:
                "linear-gradient(180deg, rgba(225,29,72,0.14), rgba(10,0,2,0.72) 42%, rgba(10,0,2,0.82))",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08), 0 0 80px rgba(225,29,72,0.12)",
            }}
          >
            {questions.map((item, i) => {
              const isOpen = open === i;
              return (
                <div key={item.q} className={isOpen ? "bg-[#E11D48]/[0.06]" : ""}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    aria-expanded={isOpen}
                  >
                    <span className="text-[15px] text-white">{item.q}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-white/35 transition ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  {isOpen ? (
                    <p className="px-6 pb-5 text-[14px] leading-relaxed text-white/45">{item.a}</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
