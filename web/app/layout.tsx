import { LandingLocaleProvider } from "@/components/landing/LandingLocale";
import { DEFAULT_LANDING_LOCALE, LANDING_LOCALE_KEY, parseLandingLocale } from "@/lib/locale";
import type { Metadata } from "next";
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

export async function generateMetadata(): Promise<Metadata> {
  const locale = parseLandingLocale(cookies().get(LANDING_LOCALE_KEY)?.value) ?? DEFAULT_LANDING_LOCALE;
  return {
    title: "CustomifyPro",
    description:
      locale === "en"
        ? "Product personalization for Shopify, TikTok Shop and Walmart."
        : "Personnalisation produit pour Shopify, TikTok Shop et Walmart.",
    icons: { icon: "/brand/customifypro-icon.svg" },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = parseLandingLocale(cookies().get(LANDING_LOCALE_KEY)?.value) ?? DEFAULT_LANDING_LOCALE;
  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={`${geist.variable} ${montserrat.variable} ${montserratAlternates.variable} ${montserratSubrayada.variable} antialiased`}>
        <LandingLocaleProvider>{children}</LandingLocaleProvider>
      </body>
    </html>
  );
}
