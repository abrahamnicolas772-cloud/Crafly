"use client";

import { AuthHintProvider } from "@/components/landing/auth-hint";
import { BackgroundGlow } from "@/components/landing/BackgroundGlow";
import { Contact } from "@/components/landing/Contact";
import { FAQ } from "@/components/landing/FAQ";
import { Features } from "@/components/landing/Features";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Navbar } from "@/components/landing/Navbar";
import { Pricing } from "@/components/landing/Pricing";
import { SectionBar } from "@/components/landing/SectionBar";
import { TrustBar } from "@/components/landing/TrustBar";

export function LandingView({ signedIn }: { signedIn: boolean; homeHref?: string }) {
  return (
    <AuthHintProvider signedIn={signedIn}>
      <div className="relative min-h-screen overflow-x-clip bg-[#0a0002] text-white">
        <a href="#main-content" className="skip-link">Skip to main content</a>
        <BackgroundGlow />
        <Navbar />
        <main id="main-content">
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
        <FAQ />
        <SectionBar />
        <Contact />
        <SectionBar />
        </main>
        <Footer />
      </div>
    </AuthHintProvider>
  );
}
