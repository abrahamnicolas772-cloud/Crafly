import { OPTION_SETS, type OptionSet } from "./mock-merchant";
import { readStore, writeStore } from "./browser-store";
import {
  adminSettingsSchema,
  defaultField,
  DEFAULT_ADMIN_SETTINGS,
  DEFAULT_MERCHANT_SETTINGS,
  merchantSettingsSchema,
  OPTION_SET_EXTRAS,
  optionSetSchema,
  type AdminSettingsData,
  type MerchantSettingsData,
  type StoredOptionSet,
} from "./settings-schema";

function asRecord(raw: unknown): Record<string, unknown> {
  return raw !== null && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
}

export const MERCHANT_SETTINGS_KEY = "crafly_merchant_settings";
export const OPTION_SETS_KEY = "crafly_option_sets";
export const ADMIN_SETTINGS_KEY = "crafly_admin_settings";

function parseMerchant(raw: unknown): MerchantSettingsData | null {
  const parsed = merchantSettingsSchema.safeParse({ ...DEFAULT_MERCHANT_SETTINGS, ...asRecord(raw) });
  return parsed.success ? parsed.data : null;
}

function parseSets(raw: unknown): StoredOptionSet[] | null {
  if (!Array.isArray(raw)) return null;
  const sets: StoredOptionSet[] = [];
  for (const item of raw) {
    const parsed = optionSetSchema.safeParse({ ...OPTION_SET_EXTRAS, ...asRecord(item) });
    if (parsed.success) sets.push(parsed.data);
  }
  return sets.length ? sets : null;
}

function parseAdmin(raw: unknown): AdminSettingsData | null {
  const parsed = adminSettingsSchema.safeParse({ ...DEFAULT_ADMIN_SETTINGS, ...asRecord(raw) });
  return parsed.success ? parsed.data : null;
}

export function loadMerchantSettings(): MerchantSettingsData {
  return readStore(MERCHANT_SETTINGS_KEY, DEFAULT_MERCHANT_SETTINGS, parseMerchant);
}

export function saveMerchantSettings(value: MerchantSettingsData) {
  writeStore(MERCHANT_SETTINGS_KEY, value);
}

export function toStoredSets(sets: OptionSet[]): StoredOptionSet[] {
  return sets.map((set) => optionSetSchema.parse(set));
}

export function loadOptionSets(): StoredOptionSet[] {
  const defaults = toStoredSets(OPTION_SETS);
  const stored = readStore(OPTION_SETS_KEY, defaults, parseSets);
  const known = new Set(stored.map((set) => set.id));
  const legacyAreas: Record<string, number[]> = {
    "os-hoodie": [0.28, 0.3, 0.22, 0.28],
    "os-mug": [0.32, 0.34, 0.18, 0.2],
    "os-tote": [0.25, 0.28, 0.3, 0.32],
  };
  const upgraded = stored.map((set) => {
    const preset = defaults.find((item) => item.id === set.id);
    if (!preset || set.mockupSrc !== "/products/tee.svg") return set;
    const legacyArea = legacyAreas[set.id];
    const wasPlaceholder = legacyArea?.every((value, index) => value === [set.printX, set.printY, set.printW, set.printH][index]);
    const legacyTote = set.id === "os-tote" && set.name === "Tote bag (brouillon)";
    let fields = set.fields;
    let fieldTypes = set.fieldTypes;
    if (legacyTote && fieldTypes.join(",") === "text,checkbox") {
      fields = [defaultField("image"), ...fields];
      fieldTypes = ["image", ...fieldTypes];
    }
    if (["os-hoodie", "os-tote"].includes(set.id) && !fields.some((field) => field.type === "dropdown")) {
      const variants = preset.fields.find((field) => field.type === "dropdown");
      if (variants) {
        fields = [...fields, variants];
        fieldTypes = [...fieldTypes, "dropdown"];
      }
    }
    if (set.id === "os-mug") {
      const variantPreset = preset.fields.find((field) => field.type === "dropdown");
      fields = fields.map((field) =>
        field.type === "dropdown" && field.choices?.map((choice) => choice.label).join(",") === "Coupe classique,Oversize,Ajusté" && variantPreset?.type === "dropdown"
          ? { ...field, choices: variantPreset.choices }
          : field,
      );
    }
    return {
      ...set,
      ...(legacyTote ? { name: "Tote bag personnalisé", active: true } : {}),
      fieldTypes,
      fields,
      mockupSrc: preset.mockupSrc,
      ...(wasPlaceholder ? { printX: preset.printX, printY: preset.printY, printW: preset.printW, printH: preset.printH } : {}),
    };
  });
  return [...upgraded, ...defaults.filter((set) => !known.has(set.id))];
}

export function saveOptionSets(sets: StoredOptionSet[]) {
  writeStore(OPTION_SETS_KEY, sets);
}

export function loadAdminSettings(): AdminSettingsData {
  return readStore(ADMIN_SETTINGS_KEY, DEFAULT_ADMIN_SETTINGS, parseAdmin);
}

export function saveAdminSettings(value: AdminSettingsData) {
  writeStore(ADMIN_SETTINGS_KEY, value);
}

export function widgetSnippet(settings: MerchantSettingsData, tenantId: string, apiKey: string) {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === "production" ? "" : "http://localhost:4000");
  if (!apiBase) return "<!-- Configurez NEXT_PUBLIC_API_URL sur Vercel pour générer le snippet du widget. -->";
  return `<script
  src="https://customifypro.com/widget.js"
  data-api-base="${apiBase}"
  data-tenant="${tenantId}"
  data-key="${apiKey}"
  data-color="${settings.widgetColor}"
  data-position="${settings.widgetPosition}"
  async
></script>`;
}
