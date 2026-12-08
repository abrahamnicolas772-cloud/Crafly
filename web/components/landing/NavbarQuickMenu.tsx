"use client";

import { HardLink } from "@/components/landing/HardLink";
import type { SessionUser } from "@/lib/mock-auth";
import { Cable, ChevronDown, CreditCard, Grid2X2, LayoutDashboard, Palette, Settings, ShoppingBag, Store } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type QuickLink = { href: string; label: string; description: string; icon: typeof LayoutDashboard };

export function NavbarQuickMenu({ user, locale }: { user: SessionUser | null; locale: "fr" | "en" }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const fr = locale === "fr";

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const links: QuickLink[] = user?.role === "admin"
    ? [
        { href: "/admin/dashboard", label: fr ? "Vue d’ensemble" : "Overview", description: fr ? "Activité de la plateforme" : "Platform activity", icon: LayoutDashboard },
        { href: "/admin/merchants", label: fr ? "Marchands" : "Merchants", description: fr ? "Comptes et boutiques" : "Accounts and stores", icon: Store },
        { href: "/admin/subscriptions", label: fr ? "Abonnements" : "Subscriptions", description: fr ? "Offres et facturation" : "Plans and billing", icon: CreditCard },
        { href: "/admin/settings", label: fr ? "Paramètres" : "Settings", description: fr ? "Configuration plateforme" : "Platform configuration", icon: Settings },
      ]
    : user?.role === "merchant"
      ? [
          { href: "/merchant/dashboard", label: fr ? "Tableau de bord" : "Dashboard", description: fr ? "Vue de votre activité" : "Your business overview", icon: LayoutDashboard },
          { href: "/studio", label: "Studio", description: fr ? "Personnalisez vos produits" : "Customize your products", icon: Palette },
          { href: "/merchant/orders", label: fr ? "Commandes" : "Orders", description: fr ? "Suivez les ventes" : "Track your sales", icon: ShoppingBag },
          { href: "/merchant/integrations", label: fr ? "Intégrations" : "Integrations", description: fr ? "Connectez vos boutiques" : "Connect your stores", icon: Cable },
        ]
      : user?.role === "client"
        ? [
            { href: "/client/dashboard", label: fr ? "Mon espace" : "My space", description: fr ? "Retrouvez votre activité" : "Your account overview", icon: LayoutDashboard },
            { href: "/studio", label: "Studio", description: fr ? "Personnalisez vos produits" : "Customize your products", icon: Palette },
            { href: "/client/orders", label: fr ? "Mes commandes" : "My orders", description: fr ? "Consultez vos achats" : "Review your purchases", icon: ShoppingBag },
            { href: "/client/settings", label: fr ? "Mon compte" : "My account", description: fr ? "Profil et préférences" : "Profile and preferences", icon: Settings },
          ]
        : [
            { href: "/#fonctionnalites", label: fr ? "Fonctionnalités" : "Features", description: fr ? "Découvrez la plateforme" : "Explore the platform", icon: Grid2X2 },
            { href: "/#tarifs", label: fr ? "Tarifs" : "Pricing", description: fr ? "Choisissez votre offre" : "Choose your plan", icon: CreditCard },
          { href: "/#docs", label: fr ? "Guide" : "Guide", description: fr ? "Démarrez avec CustomifyPro" : "Get started with CustomifyPro", icon: LayoutDashboard },
            { href: "/#contact", label: fr ? "Contact" : "Contact", description: fr ? "Parlons de votre projet" : "Talk about your project", icon: Cable },
          ];

  return (
    <div ref={rootRef} className="relative hidden lg:block lg:translate-x-10 xl:translate-x-14">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="navbar-quick-links"
        className={`inline-flex h-9 items-center gap-2 px-1 text-[11px] font-medium transition ${open ? "text-[#9af0b8]" : "text-white/55 hover:text-white"}`}
      >
        <Grid2X2 size={14} strokeWidth={1.8} />
        <span>{fr ? "Raccourcis" : "Quick links"}</span>
        <ChevronDown size={12} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <div id="navbar-quick-links" className="absolute left-0 top-[calc(100%+12px)] z-50 w-[290px] overflow-hidden rounded-xl border border-white/[0.1] bg-[#0c100e]/[0.98] p-1.5 shadow-[0_22px_60px_rgba(0,0,0,0.55)] backdrop-blur-2xl">
          <p className="px-2.5 pb-1.5 pt-2 text-[9px] font-semibold uppercase tracking-[0.15em] text-white/30">{user ? (fr ? "Accès à votre espace" : "Your workspace") : (fr ? "Explorer CustomifyPro" : "Explore CustomifyPro")}</p>
          {links.map(({ href, label, description, icon: Icon }) => (
            <HardLink key={href} href={href} onClick={() => setOpen(false)} className="group flex items-center gap-3 rounded-lg px-2.5 py-2.5 transition hover:bg-white/[0.055]">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#4ade80]/10 bg-[#4ade80]/[0.06] text-[#70df98] transition group-hover:border-[#4ade80]/20 group-hover:bg-[#4ade80]/[0.1]"><Icon size={15} strokeWidth={1.7} /></span>
              <span className="min-w-0"><span className="block text-[11px] font-medium text-white/80 group-hover:text-white">{label}</span><span className="mt-0.5 block text-[10px] text-white/35">{description}</span></span>
            </HardLink>
          ))}
        </div>
      ) : null}
    </div>
  );
}
