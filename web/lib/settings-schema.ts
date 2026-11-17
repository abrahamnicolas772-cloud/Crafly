import { z } from "zod";

export const LOCALES = ["fr", "en"] as const;
export const CURRENCIES = ["USD", "EUR", "CAD"] as const;
export const WIDGET_POSITIONS = ["bottom-right", "bottom-left", "inline"] as const;
export const FILE_FORMATS = ["png", "jpg", "webp"] as const;
export const FONT_IDS = ["script", "serif", "sans"] as const;
export const FIELD_TYPES = ["image", "text", "dropdown", "checkbox", "color"] as const;
export const TIMEZONES = ["America/Toronto", "America/New_York", "Europe/Paris", "UTC"] as const;
export const STORAGE_DRIVERS = ["disk", "s3"] as const;
export const PRINT_SIDES = ["front", "back", "sleeve"] as const;
export const TEAM_ROLES = ["owner", "atelier", "lecture"] as const;
export const RETENTION_DAYS = [7, 30, 90] as const;
export const SALES_CHANNELS = ["shopify", "tiktok", "walmart"] as const;

export const assetItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  dataUrl: z.string().min(1),
});

export const teamMemberSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  email: z.string().email(),
  role: z.enum(TEAM_ROLES),
});

export const optionalHttpUrl = z
  .string()
  .trim()
  .max(200)
  .refine((value) => value === "" || /^https?:\/\//i.test(value), "URL http(s) requise.");

export const merchantSettingsSchema = z.object({
  shopName: z.string().trim().min(2).max(80),
  logoDataUrl: z.string().nullable(),
  brandColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  address: z.string().trim().max(120),
  city: z.string().trim().max(80),
  postalCode: z.string().trim().max(20),
  country: z.string().trim().max(80),
  vat: z.string().trim().max(32),
  currency: z.enum(CURRENCIES),
  locale: z.enum(LOCALES),
  timezone: z.enum(TIMEZONES),
  widgetColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  widgetPosition: z.enum(WIDGET_POSITIONS),
  printWidth: z.number().min(1).max(100),
  printHeight: z.number().min(1).max(100),
  dpi: z.number().min(72).max(600),
  allowedFormats: z.array(z.enum(FILE_FORMATS)).min(1),
  maxFileMb: z.number().min(0.5).max(25),
  notifyOrders: z.boolean(),
  notifyQuota: z.boolean(),
  notifyEmail: z.string().email(),
  shopifyProductId: z.string().trim().max(64),
  shopifyVariantId: z.string().trim().max(80),
  sku: z.string().trim().max(64),
  allowedDomains: z.string().max(400),
  webhookUrl: optionalHttpUrl,
  printFront: z.boolean(),
  printBack: z.boolean(),
  printSleeve: z.boolean(),
  bleedMm: z.number().min(0).max(20),
  safetyMm: z.number().min(0).max(20),
  fileNamePattern: z.string().trim().min(3).max(80),
  previewDpi: z.number().min(72).max(600),
  retentionDays: z.union([z.literal(7), z.literal(30), z.literal(90)]),
  customFonts: z.array(assetItemSchema).max(8),
  cliparts: z.array(assetItemSchema).max(12),
  manualReview: z.boolean(),
  forbiddenWords: z.string().max(400),
  minFontPx: z.number().min(8).max(120),
  quotaAlertPercent: z.number().min(1).max(100),
  team: z.array(teamMemberSchema).max(12),
  termsUrl: optionalHttpUrl,
  privacyUrl: optionalHttpUrl,
  transparentBg: z.boolean(),
  watermarkPreview: z.boolean(),
});

export type MerchantSettingsData = z.infer<typeof merchantSettingsSchema>;

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Mot de passe actuel requis."),
    newPassword: z.string().min(8, "Au moins 8 caractères."),
    confirmPassword: z.string().min(8),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas.",
    path: ["confirmPassword"],
  });

export const optionChoiceSchema = z.object({
  label: z.string().trim().min(1).max(40),
  extra: z.number().min(0).max(999),
});

export const optionFieldSchema = z.object({
  type: z.enum(FIELD_TYPES),
  required: z.boolean(),
  extraCost: z.number().min(0).max(999),
  maxChars: z.number().min(1).max(200).optional(),
  fonts: z.array(z.enum(FONT_IDS)).optional(),
  fileTypes: z.array(z.enum(FILE_FORMATS)).optional(),
  maxFileMb: z.number().min(0.5).max(25).optional(),
  choices: z.array(optionChoiceSchema).optional(),
});

export type OptionFieldConfig = z.infer<typeof optionFieldSchema>;

export const optionSetSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  fieldTypes: z.array(z.enum(FIELD_TYPES)).min(1),
  fields: z.array(optionFieldSchema).min(1),
  createdAt: z.string(),
  createdAtLabel: z.string(),
  active: z.boolean(),
  sku: z.string().trim().max(64),
  mockupSrc: z.string().max(400),
  printX: z.number().min(0).max(1),
  printY: z.number().min(0).max(1),
  printW: z.number().min(0.05).max(1),
  printH: z.number().min(0.05).max(1),
  rotateEnabled: z.boolean(),
  scaleMin: z.number().min(0.2).max(2),
  scaleMax: z.number().min(0.5).max(4),
  lockLayers: z.boolean(),
  charWhitelist: z.string().max(200),
  curvedText: z.boolean(),
  shopifyVariantId: z.string().trim().max(80),
  extraFront: z.number().min(0).max(999),
  extraBack: z.number().min(0).max(999),
  extraSleeve: z.number().min(0).max(999),
  extraShopify: z.number().min(0).max(999),
  extraTiktok: z.number().min(0).max(999),
  extraWalmart: z.number().min(0).max(999),
});

export type StoredOptionSet = z.infer<typeof optionSetSchema>;

export const adminPlanSchema = z.object({
  id: z.enum(["starter", "pro", "scale"]),
  name: z.string().min(1).max(40),
  price: z.number().min(0).max(9999),
  orderQuota: z.number().min(0).max(100000),
  commissionPercent: z.number().min(0).max(100),
});

export const adminSettingsSchema = z.object({
  plans: z.array(adminPlanSchema).length(3),
  smtpHost: z.string().trim().max(120),
  smtpPort: z.number().int().min(1).max(65535),
  smtpFrom: z.string().email(),
  storageDriver: z.enum(STORAGE_DRIVERS),
  s3Bucket: z.string().trim().max(80),
  flags: z.object({
    tiktok: z.boolean(),
    walmart: z.boolean(),
    studioPaywall: z.boolean(),
    emails: z.boolean(),
  }),
  trialDays: z.number().int().min(0).max(90),
  maintenanceMode: z.boolean(),
  supportEmail: z.string().email(),
  invoicePrefix: z.string().trim().min(1).max(12),
  platformVat: z.number().min(0).max(30),
  apiRateLimit: z.number().int().min(10).max(10000),
  logRetentionDays: z.number().int().min(1).max(365),
  ipAllowlist: z.string().max(400),
  merchantFlags: z.array(
    z.object({
      merchantId: z.string(),
      tiktok: z.boolean(),
      walmart: z.boolean(),
      studioPaywall: z.boolean(),
      emails: z.boolean(),
    }),
  ),
});

export type AdminSettingsData = z.infer<typeof adminSettingsSchema>;

export const DEFAULT_MERCHANT_SETTINGS: MerchantSettingsData = {
  shopName: "Boutique Test",
  logoDataUrl: null,
  brandColor: "#E11D48",
  address: "1200 Rue Saint-Laurent",
  city: "Montréal",
  postalCode: "H2X 2S5",
  country: "Canada",
  vat: "TPS 123456789",
  currency: "USD",
  locale: "fr",
  timezone: "America/Toronto",
  widgetColor: "#E11D48",
  widgetPosition: "bottom-right",
  printWidth: 30,
  printHeight: 40,
  dpi: 300,
  allowedFormats: ["png", "jpg", "webp"],
  maxFileMb: 5,
  notifyOrders: true,
  notifyQuota: true,
  notifyEmail: "client@test.local",
  shopifyProductId: "gid://shopify/Product/1001",
  shopifyVariantId: "gid://shopify/ProductVariant/2001",
  sku: "TEE-PHOTO-01",
  allowedDomains: "boutique-test.myshopify.com",
  webhookUrl: "https://hooks.crafly.local/orders",
  printFront: true,
  printBack: true,
  printSleeve: false,
  bleedMm: 3,
  safetyMm: 2,
  fileNamePattern: "{order}-{sku}-{side}.png",
  previewDpi: 150,
  retentionDays: 30,
  customFonts: [],
  cliparts: [],
  manualReview: false,
  forbiddenWords: "",
  minFontPx: 18,
  quotaAlertPercent: 80,
  team: [{ id: "tm-owner", name: "Boutique Test", email: "client@test.local", role: "owner" }],
  termsUrl: "https://crafly.app/cgv",
  privacyUrl: "https://crafly.app/confidentialite",
  transparentBg: false,
  watermarkPreview: true,
};

export const DEFAULT_ADMIN_SETTINGS: AdminSettingsData = {
  plans: [
    { id: "starter", name: "Starter", price: 29, orderQuota: 300, commissionPercent: 8 },
    { id: "pro", name: "Pro", price: 59, orderQuota: 1500, commissionPercent: 5 },
    { id: "scale", name: "Scale", price: 119, orderQuota: 0, commissionPercent: 3 },
  ],
  smtpHost: "smtp.crafly.local",
  smtpPort: 587,
  smtpFrom: "hello@crafly.app",
  storageDriver: "disk",
  s3Bucket: "crafly-prod-files",
  flags: {
    tiktok: true,
    walmart: true,
    studioPaywall: true,
    emails: false,
  },
  trialDays: 14,
  maintenanceMode: false,
  supportEmail: "support@crafly.app",
  invoicePrefix: "CRF",
  platformVat: 0,
  apiRateLimit: 120,
  logRetentionDays: 90,
  ipAllowlist: "",
  merchantFlags: [
    { merchantId: "m-boutique-test", tiktok: false, walmart: false, studioPaywall: true, emails: true },
    { merchantId: "m-print-atelier", tiktok: true, walmart: false, studioPaywall: true, emails: true },
    { merchantId: "m-nordik", tiktok: true, walmart: true, studioPaywall: true, emails: false },
  ],
};

export const OPTION_SET_EXTRAS = {
  rotateEnabled: true,
  scaleMin: 0.6,
  scaleMax: 2.4,
  lockLayers: false,
  charWhitelist: "",
  curvedText: false,
  shopifyVariantId: "",
  extraFront: 0,
  extraBack: 8,
  extraSleeve: 12,
  extraShopify: 0,
  extraTiktok: 2,
  extraWalmart: 2,
} as const;

export function defaultField(type: OptionFieldConfig["type"]): OptionFieldConfig {
  if (type === "text") {
    return { type, required: true, extraCost: 0, maxChars: 30, fonts: ["script", "serif", "sans"] };
  }
  if (type === "image") {
    return { type, required: true, extraCost: 0, fileTypes: ["png", "jpg", "webp"], maxFileMb: 5 };
  }
  if (type === "dropdown") {
    return {
      type,
      required: true,
      extraCost: 0,
      choices: [
        { label: "Coupe classique", extra: 0 },
        { label: "Oversize", extra: 6 },
        { label: "Ajusté", extra: 3 },
      ],
    };
  }
  if (type === "checkbox") {
    return { type, required: false, extraCost: 8 };
  }
  return { type, required: false, extraCost: 0 };
}
