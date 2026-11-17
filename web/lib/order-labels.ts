import type { OrderStatus } from "./types";

export const STATUS_LABELS: Record<OrderStatus, string> = {
  received: "En attente",
  customizing: "En production",
  ready: "Prêt atelier",
  sent_to_workshop: "Expédiée",
  fulfilled: "Livrée",
  error: "Erreur",
};

export const CHANNEL_LABELS: Record<string, string> = {
  shopify: "Shopify",
  tiktok: "TikTok Shop",
  walmart: "Walmart",
  manual: "Manuel",
};

export const CHANNEL_LOGOS: Record<string, string> = {
  shopify: "/logos/shopify.svg",
  tiktok: "/logos/tiktok.svg",
  walmart: "/logos/walmart.svg",
};

export type OrderFilter = "all" | "pending" | "production" | "shipped";

export const FILTER_PILLS: { id: OrderFilter; label: string }[] = [
  { id: "all", label: "Toutes" },
  { id: "pending", label: "En attente" },
  { id: "production", label: "En production" },
  { id: "shipped", label: "Expédiées" },
];

export function matchesFilter(status: OrderStatus, filter: OrderFilter) {
  if (filter === "all") return true;
  if (filter === "pending") return status === "received";
  if (filter === "production") return status === "customizing" || status === "ready";
  return status === "sent_to_workshop" || status === "fulfilled";
}
