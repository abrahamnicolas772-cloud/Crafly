"use client";

import { FadeIn } from "@/components/landing/motion";
import { useLandingCopy } from "@/components/landing/LandingLocale";
import { contactAction, type ContactState } from "@/lib/actions";
import { useFormState, useFormStatus } from "react-dom";

const initial: ContactState = { error: null, ok: false };

const fieldClass =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-base text-white outline-none placeholder:text-white/35 transition focus:border-[#E11D48]/50 focus:bg-white/[0.06] focus:ring-4 focus:ring-[#E11D48]/15";

function Submit() {
  const { pending } = useFormStatus();
  const t = useLandingCopy();
  return (
    <button
      type="submit"
      disabled={pending}
      className="btn-glass btn-glass-primary mt-1 h-12 w-full text-[15px] font-semibold disabled:opacity-60"
    >
      <span>{pending ? t.contact.sending : t.contact.send}</span>
    </button>
  );
}

export function Contact() {
  const [state, action] = useFormState(contactAction, initial);
  const t = useLandingCopy();

  return (
    <section id="contact" className="relative scroll-mt-20 overflow-hidden py-20 lg:py-28">
      <div className="pointer-events-none absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/contact-bg.jpg"
          alt=""
          className="h-full w-full scale-105 object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#0a0002]/72" />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 70% 80% at 50% 45%, rgba(225,29,72,0.22), transparent 68%), linear-gradient(180deg, rgba(10,0,2,0.72) 0%, rgba(10,0,2,0.48) 42%, rgba(10,0,2,0.82) 100%)",
          }}
        />
      </div>
      <div className="relative mx-auto grid max-w-[1120px] items-center gap-12 px-5 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
        <FadeIn>
          <h2 className="font-poppins text-[2.35rem] font-bold tracking-tight text-white sm:text-[3rem]">
            {t.contact.title}
          </h2>
          <div className="mt-5 max-w-lg space-y-4 text-lg leading-relaxed text-white/70 sm:text-xl">
            <p>{t.contact.p1}</p>
            <p>{t.contact.p2}</p>
          </div>
        </FadeIn>
        <FadeIn delay={0.06}>
          {state.ok ? (
            <div className="rounded-2xl border border-white/[0.12] bg-[#0a0002]/55 px-6 py-10 text-center backdrop-blur-xl">
              <p className="text-xl font-semibold text-white">{t.contact.sent}</p>
              <p className="mt-2 text-base text-white/60">{t.contact.back}</p>
            </div>
          ) : (
            <form action={action} className="space-y-3 rounded-2xl border border-white/[0.12] bg-[#0a0002]/55 p-5 backdrop-blur-xl sm:p-7">
              <label className="block">
                <span className="sr-only">{t.contact.shop}</span>
                <input name="shop" type="text" required minLength={2} placeholder={t.contact.shop} className={fieldClass} />
              </label>
              <label className="block">
                <span className="sr-only">{t.contact.email}</span>
                <input name="email" type="email" required autoComplete="email" placeholder={t.contact.email} className={fieldClass} />
              </label>
              <label className="block">
                <span className="sr-only">{t.contact.channel}</span>
                <select
                  name="channel"
                  required
                  defaultValue=""
                  className={`${fieldClass} appearance-none [&>option]:bg-[#1a0508] [&>option]:text-white`}
                >
                  <option value="" disabled>
                    {t.contact.channel}
                  </option>
                  <option value="shopify">Shopify</option>
                  <option value="tiktok">TikTok Shop</option>
                  <option value="walmart">Walmart</option>
                  <option value="autre">{t.contact.other}</option>
                </select>
              </label>
              <label className="block">
                <span className="sr-only">{t.contact.message}</span>
                <textarea
                  name="message"
                  required
                  minLength={10}
                  rows={4}
                  placeholder={t.contact.message}
                  className={`${fieldClass} resize-none`}
                />
              </label>
              {state.error ? <p className="text-center text-sm text-[#fb7185]">{state.error}</p> : null}
              <Submit />
            </form>
          )}
        </FadeIn>
      </div>
    </section>
  );
}
