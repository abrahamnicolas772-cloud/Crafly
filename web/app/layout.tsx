import { LandingLocaleProvider } from "@/components/landing/LandingLocale";
import { LANDING_LOCALE_KEY, parseLandingLocale } from "@/lib/locale";
import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = parseLandingLocale(cookies().get(LANDING_LOCALE_KEY)?.value) ?? "fr";
  return {
    title: "Crafly",
    description:
      locale === "en"
        ? "Product personalization for Shopify, TikTok Shop and Walmart."
        : "Personnalisation produit pour Shopify, TikTok Shop et Walmart.",
    icons: { icon: "/brand/crafly-logo.png" },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = parseLandingLocale(cookies().get(LANDING_LOCALE_KEY)?.value) ?? "fr";
  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={`${inter.className} ${poppins.variable} antialiased`}>
        <LandingLocaleProvider>{children}</LandingLocaleProvider>
      </body>
    </html>
  );
}
