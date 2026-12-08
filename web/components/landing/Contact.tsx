"use client";

import { FadeIn } from "@/components/landing/motion";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useLandingCopy } from "@/components/landing/LandingLocale";
import { contactAction, type ContactState } from "@/lib/actions";
import { ArrowUpRight } from "lucide-react";
import { useFormState, useFormStatus } from "react-dom";

const initial: ContactState = { error: null, ok: false };

const fieldClass =
  "w-full border-0 border-b border-white/[0.18] bg-transparent px-0 py-3 text-[12px] text-white outline-none transition placeholder:text-white/35 focus:border-[#4ade80] focus:ring-0";

const channels = [
  { value: "shopify", label: "Shopify" },
  { value: "tiktok", label: "TikTok Shop" },
  { value: "walmart", label: "Walmart" },
  { value: "autre", label: "Other" },
] as const;

function Submit() {
  const { pending } = useFormStatus();
  const t = useLandingCopy();
  return (
    <button type="submit" disabled={pending} className="landing-cta mt-2 flex h-10 w-full items-center justify-center gap-2 text-[11px] font-semibold disabled:opacity-60">
      <span>{pending ? t.contact.sending : t.contact.send}</span><ArrowUpRight size={13} />
    </button>
  );
}

export function Contact() {
  const [state, action] = useFormState(contactAction, initial);
  const t = useLandingCopy();

  return (
    <section id="contact" className="relative scroll-mt-20 overflow-hidden border-y border-white/[0.06] bg-[#080a09] py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-[1120px] px-5 sm:px-8">
        <div className="grid overflow-hidden border border-white/[0.08] shadow-[0_28px_100px_rgba(0,0,0,0.3)] md:grid-cols-[1fr_0.9fr]">
          <FadeIn className="relative flex min-h-[390px] flex-col justify-between overflow-hidden bg-[linear-gradient(145deg,#174d2d_0%,#0d2416_58%,#0a120d_100%)] p-6 sm:min-h-[470px] sm:p-9 lg:p-11">
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-[300px] w-[300px] rounded-full border-[24px] border-[#4ade80]/10" />
            <div aria-hidden className="pointer-events-none absolute bottom-[-170px] left-[-130px] h-[350px] w-[350px] rounded-full bg-[#22c55e]/10 blur-[90px]" />
            <div className="relative">
              <BrandLogo heightClass="h-8" className="max-w-[190px]" />
              <p className="mt-8 max-w-[420px] text-[10px] font-medium uppercase tracking-[0.17em] text-[#9de6b1]">{t.contact.title}</p>
              <h2 className="mt-3 max-w-[480px] font-poppins text-[2.2rem] font-semibold leading-[1.04] tracking-[-0.045em] text-white sm:text-[2.8rem]">{t.contact.lead}</h2>
              <p className="mt-4 max-w-[440px] text-[12px] leading-relaxed text-white/60 sm:text-[13px]">{t.contact.p1}</p>
            </div>
            <div className="relative mt-10 border-t border-white/[0.12] pt-4 text-[10px] text-white/40">{t.footer.blurb}</div>
          </FadeIn>

          <FadeIn delay={0.06} className="bg-[#0b0e0c] p-6 sm:p-9 lg:p-11">
            {state.ok ? (
              <div className="flex h-full min-h-[360px] flex-col items-start justify-center">
                <span className="mb-5 grid h-10 w-10 place-items-center border border-[#4ade80]/25 bg-[#22c55e]/10 text-[#4ade80]">✓</span>
                <h3 className="text-xl font-semibold text-white">{t.contact.sent}</h3>
                <p className="mt-2 text-[12px] text-white/50">{t.contact.back}</p>
              </div>
            ) : (
              <form action={action} className="flex h-full flex-col">
                <h3 className="font-poppins text-[1.45rem] font-semibold leading-tight tracking-[-0.03em] text-white sm:text-[1.7rem]">{t.contact.formTitle}</h3>
                <p className="mt-2 text-[11px] leading-relaxed text-white/45">{t.contact.formBody}</p>

                <fieldset className="mt-5">
                  <legend className="mb-2.5 text-[9px] font-medium text-white/55">{t.contact.interested}</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {channels.map((channel) => (
                      <label key={channel.value} className="cursor-pointer">
                        <input className="peer sr-only" type="radio" name="channel" value={channel.value} required />
                        <span className="block border border-white/[0.15] px-2.5 py-1 text-[9px] text-white/55 transition peer-checked:border-[#4ade80]/70 peer-checked:bg-[#22c55e]/10 peer-checked:text-[#a5edba] hover:border-white/30">{channel.value === "autre" ? t.contact.other : channel.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="mt-3 space-y-1">
                  <label className="block"><span className="sr-only">{t.contact.shop}</span><input name="shop" type="text" required minLength={2} placeholder={t.contact.shop} className={fieldClass} /></label>
                  <label className="block"><span className="sr-only">{t.contact.email}</span><input name="email" type="email" required autoComplete="email" placeholder={t.contact.email} className={fieldClass} /></label>
                  <label className="block"><span className="sr-only">{t.contact.message}</span><textarea name="message" required minLength={10} rows={3} placeholder={t.contact.message} className={`${fieldClass} resize-none`} /></label>
                </div>
                {state.error ? <p className="mt-2 text-[10px] text-[#ff8b8b]">{state.error}</p> : null}
                <Submit />
              </form>
            )}
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
