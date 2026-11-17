"use client";

import { FadeIn } from "@/components/landing/motion";
import { HardLink } from "@/components/landing/HardLink";
import { SectionWash } from "@/components/landing/SectionWash";

export function FinalCTA() {
  return (
    <section className="relative overflow-hidden py-24 lg:py-32">
      <SectionWash intensity={0.22} />
      <FadeIn className="relative mx-auto max-w-[760px] px-5 text-center">
        <h2 className="text-[2.1rem] font-normal tracking-tight text-white sm:text-[3rem]">
          La nouvelle façon de vendre du personnalisé.
        </h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <HardLink href="/studio" className="btn-glass btn-glass-primary h-11 px-7 text-[14px] font-semibold">
            <span>Ouvrir le studio</span>
          </HardLink>
          <HardLink href="/login" className="btn-glass btn-glass-secondary h-11 px-7 text-[14px] font-medium">
            <span>Espace admin</span>
          </HardLink>
        </div>
      </FadeIn>
    </section>
  );
}
