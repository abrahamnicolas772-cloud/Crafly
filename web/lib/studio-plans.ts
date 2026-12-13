export const STUDIO_PLAN_IDS = ["starter", "pro", "scale"] as const;

export type StudioPlanId = (typeof STUDIO_PLAN_IDS)[number];

export type StudioPlan = {
  id: StudioPlanId;
  name: string;
  price: string;
  detail: string;
  items: string[];
};

export const STUDIO_PLANS: Record<StudioPlanId, StudioPlan> = {
  starter: {
    id: "starter",
    name: "Starter",
    price: "14.99",
    detail: "300 commandes / mois",
    items: ["300 commandes / mois", "Shopify uniquement", "Widget + stockage", "Support email"],
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: "39.99",
    detail: "1 500 commandes / mois",
    items: ["1 500 commandes / mois", "1 canal au choix", "Shopify, TikTok Shop ou Walmart", "Dashboard admin", "Fichiers atelier HD"],
  },
  scale: {
    id: "scale",
    name: "Scale",
    price: "119.99",
    detail: "Commandes illimitées",
    items: ["Commandes illimitées", "Tous les canaux sans limite", "Support prioritaire", "Onboarding dédié"],
  },
};

export function isStudioPlanId(value: string): value is StudioPlanId {
  return (STUDIO_PLAN_IDS as readonly string[]).includes(value);
}

export function getStudioPlan(value: string | null | undefined): StudioPlan | null {
  if (!value || !isStudioPlanId(value)) return null;
  return STUDIO_PLANS[value];
}
