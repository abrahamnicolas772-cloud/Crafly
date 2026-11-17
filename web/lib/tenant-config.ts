import { OPTION_SETS, type OptionSet } from "./mock-merchant";
import { readStore, writeStore } from "./browser-store";
import {
  adminSettingsSchema,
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
  return readStore(OPTION_SETS_KEY, toStoredSets(OPTION_SETS), parseSets);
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
  return `<script
  src="https://cdn.crafly.app/widget.js"
  data-tenant="${tenantId}"
  data-key="${apiKey}"
  data-color="${settings.widgetColor}"
  data-position="${settings.widgetPosition}"
  data-origins="${settings.allowedDomains}"
  async
></script>`;
}
