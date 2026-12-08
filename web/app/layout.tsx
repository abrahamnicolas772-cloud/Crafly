import { LandingLocaleProvider } from "@/components/landing/LandingLocale";
import { LANDING_LOCALE_KEY, parseLandingLocale } from "@/lib/locale";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import "./globals.css";

const geist = localFont({
  src: "./fonts/GeistVF.woff",
  weight: "100 900",
  variable: "--font-geist",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = parseLandingLocale(cookies().get(LANDING_LOCALE_KEY)?.value) ?? "fr";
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
  const locale = parseLandingLocale(cookies().get(LANDING_LOCALE_KEY)?.value) ?? "fr";
  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={`${geist.variable} antialiased`}>
        <LandingLocaleProvider>{children}</LandingLocaleProvider>
      </body>
    </html>
  );
}
