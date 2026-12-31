import { LandingView } from "@/components/landing/LandingView";
import { getSession, homeForRole, SESSION_COOKIE } from "@/lib/mock-auth";
import { cookies } from "next/headers";
import type { Metadata } from "next";

export const metadata: Metadata = { alternates: { canonical: "/", languages: { "en-US": "/", "fr-FR": "/fr", "x-default": "/" } }, openGraph: { url: "/" } };

export default function Page() {
  const session = getSession(cookies().get(SESSION_COOKIE)?.value);
  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "WebSite", "@id": "https://www.customifypro.com/#website", url: "https://www.customifypro.com/", name: "CustomifyPro" },
        { "@type": "SoftwareApplication", name: "CustomifyPro", url: "https://www.customifypro.com/", applicationCategory: "BusinessApplication", operatingSystem: "Web", description: "Product personalization studio and custom order management for online merchants." },
      ],
    }) }} />
    <LandingView
      signedIn={Boolean(session)}
      homeHref={session ? homeForRole(session) : "/login"}
      user={session}
    />
    </>
  );
}
