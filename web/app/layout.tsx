import { LandingLocaleProvider } from "@/components/landing/LandingLocale";
import { NavigationLoading } from "@/components/landing/NavigationLoading";
import { Suspense } from "react";
import { DEFAULT_LANDING_LOCALE, LANDING_LOCALE_KEY, parseLandingLocale } from "@/lib/locale";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { montserrat, montserratAlternates, montserratSubrayada } from "@/app/studio-fonts";
import { cookies } from "next/headers";
import "./globals.css";

const geist = localFont({
  src: "./fonts/GeistVF.woff",
  weight: "100 900",
  variable: "--font-geist",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#063b29",
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = parseLandingLocale(cookies().get(LANDING_LOCALE_KEY)?.value) ?? DEFAULT_LANDING_LOCALE;
  return {
    metadataBase: new URL("https://www.customifypro.com"),
    title: { default: locale === "en" ? "CustomifyPro | Product Personalization & Order Automation" : "CustomifyPro | Personnalisation produit et commandes", template: "%s | CustomifyPro" },
    description:
      locale === "en"
        ? "CustomifyPro helps online sellers customize mugs, hoodies and tumblers, prepare print files and manage personalized product orders with CustomifyPro Studio."
        : "Créez des designs personnalisés, préparez vos fichiers d’impression et gérez vos commandes avec CustomifyPro Studio.",
    icons: { icon: [{ url: "/brand/customifypro-icon.svg", type: "image/svg+xml" }, { url: "/brand/customifypro-icon.png", sizes: "192x192", type: "image/png" }], apple: "/brand/customifypro-icon.png" },
    openGraph: { type: "website", siteName: "CustomifyPro", title: "CustomifyPro | Product Personalization Studio", description: "Create personalized products and manage print-ready orders in one workspace.", images: [{ url: "/brand/customifypro-icon.png", width: 192, height: 192 }] },
    twitter: { card: "summary", title: "CustomifyPro | Product Personalization Studio", description: "Product personalization and order workflows for online merchants.", images: ["/brand/customifypro-icon.png"] },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = parseLandingLocale(cookies().get(LANDING_LOCALE_KEY)?.value) ?? DEFAULT_LANDING_LOCALE;
  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={`${geist.variable} ${montserrat.variable} ${montserratAlternates.variable} ${montserratSubrayada.variable} antialiased`}>
        <LandingLocaleProvider>{children}<Suspense fallback={null}><NavigationLoading /></Suspense></LandingLocaleProvider>
      </body>
    </html>
  );
}
