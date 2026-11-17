"use client";

import { AuthHintProvider } from "@/components/landing/auth-hint";
import { BackgroundGlow } from "@/components/landing/BackgroundGlow";
import { Contact } from "@/components/landing/Contact";
import { CookieBanner } from "@/components/landing/CookieBanner";
import { FAQ } from "@/components/landing/FAQ";
import { Features } from "@/components/landing/Features";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Navbar } from "@/components/landing/Navbar";
import { Pricing } from "@/components/landing/Pricing";
import { SectionBar } from "@/components/landing/SectionBar";
import { Testimonials } from "@/components/landing/Testimonials";
import { TrustBar } from "@/components/landing/TrustBar";
import type { SessionUser } from "@/lib/mock-auth";

export function LandingView({
  signedIn,
  homeHref = "/merchant/dashboard",
  user = null,
}: {
  signedIn: boolean;
  homeHref?: string;
  user?: SessionUser | null;
}) {
  return (
    <AuthHintProvider signedIn={signedIn}>
      <div className="relative min-h-screen overflow-x-clip bg-[#0a0002] text-white">
        <BackgroundGlow />
        <Navbar homeHref={homeHref} user={user} />
        <Hero />
        <SectionBar />
        <TrustBar />
        <SectionBar />
        <Features />
        <SectionBar />
        <HowItWorks />
        <SectionBar />
        <Pricing />
        <SectionBar />
        <Testimonials />
        <SectionBar />
        <FAQ />
        <SectionBar />
        <Contact />
        <SectionBar />
        <Footer />
        <CookieBanner />
      </div>
    </AuthHintProvider>
  );
}
