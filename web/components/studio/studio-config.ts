import { OPTION_SETS, type OptionSet } from "@/lib/mock-merchant";
import { DEFAULT_MERCHANT_SETTINGS, optionSetSchema, type MerchantSettingsData, type OptionFieldConfig, type StoredOptionSet } from "@/lib/settings-schema";
import { STUDIO_BASE_PRICE, STUDIO_EXTRA_PRINT, STUDIO_FONTS, STUDIO_OPTIONS, type StudioFontId, type StudioState } from "./types";

export type StudioConfig = {
  settings: MerchantSettingsData;
  optionSet: StoredOptionSet;
};

export function fieldOf(config: StudioConfig, type: OptionFieldConfig["type"]): OptionFieldConfig | undefined {
  return config.optionSet.fields.find((field) => field.type === type);
}

export function createStudioConfig(settings: MerchantSettingsData, sets: OptionSet[], setId?: string | null): StudioConfig {
  const optionSet = (setId ? sets.find((item) => item.id === setId) : undefined)
    ?? sets.find((item) => item.id === "os-mug" && item.active)
    ?? sets.find((item) => item.active) ?? sets[0] ?? OPTION_SETS[0];
  return { settings, optionSet };
}

export function loadStudioConfig(setId?: string | null): StudioConfig {
  return createStudioConfig(DEFAULT_MERCHANT_SETTINGS, OPTION_SETS.map((set) => optionSetSchema.parse(set)), setId);
}

export function allowedFonts(config: StudioConfig): StudioFontId[] {
  const fonts = fieldOf(config, "text")?.fonts;
  if (!fonts?.length) return STUDIO_FONTS.map((font) => font.id);
  return fonts;
}

export function textMax(config: StudioConfig) {
  return fieldOf(config, "text")?.maxChars ?? 30;
}

export function studioTotalFor(state: StudioState, config: StudioConfig) {
  let total = config.optionSet.basePrice ?? STUDIO_BASE_PRICE;
  const dropdown = fieldOf(config, "dropdown");
  if (dropdown?.choices?.length) {
    total += dropdown.choices[state.choiceIndex]?.extra ?? 0;
  } else {
    const option = STUDIO_OPTIONS.find((item) => item.id === state.optionId);
    if (!dropdown) total += option?.extra ?? 0;
  }
  const image = fieldOf(config, "image");
  if (image) total += new Set(state.layers.filter((layer) => layer.kind === "image" && layer.visible).map((layer) => layer.side)).size * image.extraCost;
  const text = fieldOf(config, "text");
  if (text) total += new Set(state.layers.filter((layer) => layer.kind === "text" && layer.visible && layer.text.trim()).map((layer) => layer.side)).size * text.extraCost;
  const checkbox = fieldOf(config, "checkbox");
  if (state.extraPrint) total += checkbox?.extraCost ?? STUDIO_EXTRA_PRINT;
  const color = fieldOf(config, "color");
  if (color) total += color.extraCost;
  const sides = new Set(state.layers.filter((layer) => layer.visible && (layer.kind !== "text" || layer.text.trim())).map((layer) => layer.side));
  if (!sides.size) sides.add("front");
  if (sides.has("front")) total += config.optionSet.extraFront;
  if (sides.has("back")) total += config.optionSet.extraBack;
  if (sides.has("sleeve")) total += config.optionSet.extraSleeve;
  if (sides.has("sleeve-left")) total += config.optionSet.extraSleeve;
  if (sides.has("sleeve-right")) total += config.optionSet.extraSleeve;
  total += config.optionSet.extraShopify;
  return total;
}

export function filterText(raw: string, whitelist: string) {
  if (!whitelist.trim()) return raw;
  const allowed = new Set(whitelist.split(""));
  return Array.from(raw)
    .filter((char) => allowed.has(char) || char === " ")
    .join("");
}

export function containsForbidden(text: string, words: string) {
  const list = words
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const hay = text.toLowerCase();
  return list.find((word) => hay.includes(word)) ?? null;
}

export function productionFileName(pattern: string, sku: string, side: string) {
  return pattern.replace("{order}", "CMD-DRAFT").replace("{sku}", sku || "SKU").replace("{side}", side);
}
