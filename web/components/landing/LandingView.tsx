"use client";

import { AuthHintProvider } from "@/components/landing/auth-hint";
import { BackgroundGlow } from "@/components/landing/BackgroundGlow";
import { Contact } from "@/components/landing/Contact";
import { CookieBanner } from "@/components/landing/CookieBanner";
import { FAQ } from "@/components/landing/FAQ";
import { FinalCTA } from "@/components/landing/FinalCta";
import { Features } from "@/components/landing/Features";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Navbar } from "@/components/landing/Navbar";
import { Pricing } from "@/components/landing/Pricing";
import { TrustBar } from "@/components/landing/TrustBar";
import { Testimonials } from "@/components/landing/Testimonials";
import { Tutorials } from "@/components/landing/Tutorials";
import { ProductionResources } from "@/components/landing/ProductionResources";
import { PlatformOverview } from "@/components/landing/PlatformOverview";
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
      <div className="landing-shell relative min-h-screen overflow-x-clip bg-[#031b12] text-white">
        <BackgroundGlow />
        <Navbar homeHref={homeHref} user={user} />
        <main>
          <Hero />
          <TrustBar />
          <PlatformOverview />
          <Features />
          <HowItWorks />
          <ProductionResources />
          <Tutorials />
          <Pricing />
          <Testimonials />
          <FAQ />
          <FinalCTA />
          <Contact />
        </main>
        <Footer />
        <CookieBanner />
      </div>
    </AuthHintProvider>
  );
}
