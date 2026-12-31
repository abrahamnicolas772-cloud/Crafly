import { LandingLocaleProvider } from "@/components/landing/LandingLocale";
import { LandingView } from "@/components/landing/LandingView";
import { getSession, homeForRole, SESSION_COOKIE } from "@/lib/mock-auth";
import type { Metadata } from "next";
import { cookies } from "next/headers";

export const metadata: Metadata = {
  title: "CustomifyPro | Personnalisation de produits et gestion des commandes",
  description: "Personnalisez vos produits, préparez vos fichiers d’impression et gérez vos commandes avec CustomifyPro Studio.",
  alternates: { canonical: "/fr", languages: { "en-US": "/", "fr-FR": "/fr", "x-default": "/" } },
  openGraph: { locale: "fr_FR", url: "/fr" },
};

export default function FrenchHomePage() {
  const session = getSession(cookies().get(SESSION_COOKIE)?.value);
  return <LandingLocaleProvider initialLocale="fr"><LandingView signedIn={Boolean(session)} homeHref={session ? homeForRole(session) : "/login"} user={session} /></LandingLocaleProvider>;
}
