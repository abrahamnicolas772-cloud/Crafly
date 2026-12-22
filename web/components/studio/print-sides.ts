import type { MerchantSettingsData, StoredOptionSet } from "@/lib/settings-schema";
import type { PrintSide } from "./types";

export const ALL_PRINT_SIDES: readonly PrintSide[] = ["front", "back", "sleeve", "sleeve-left", "sleeve-right", "neck-inner"];

export function availablePrintSides(settings: MerchantSettingsData, product: StoredOptionSet): PrintSide[] {
  const apparel = /tee|t-shirt|hoodie|shirt|sweatshirt/i.test(`${product.id} ${product.name} ${product.mockupSrc}`);
  return [
    ...(settings.printFront || apparel ? ["front" as const] : []),
    ...(settings.printBack || apparel ? ["back" as const] : []),
    ...(apparel ? ["sleeve-left" as const, "sleeve-right" as const, "neck-inner" as const] : settings.printSleeve ? ["sleeve" as const] : []),
  ];
}

export function printSideLabel(side: PrintSide, labels: { front: string; back: string; sleeve: string }) {
  const locale = labels.front === "Recto" ? "fr" : "en";
  if (side === "front") return locale === "fr" ? "Face avant" : "Front side";
  if (side === "back") return locale === "fr" ? "Face arrière" : "Back side";
  if (side === "sleeve") return labels.sleeve;
  if (side === "sleeve-left") return locale === "fr" ? "Manche gauche" : "Sleeve left";
  if (side === "sleeve-right") return locale === "fr" ? "Manche droite" : "Sleeve right";
  return locale === "fr" ? "Étiquette intérieure du col" : "Neck label inner";
}
