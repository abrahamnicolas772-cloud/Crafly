import { defaultField, OPTION_SET_EXTRAS, type StoredOptionSet } from "./settings-schema";

export const OPTION_FIELD_TYPES = [
  { id: "image", label: "Upload image" },
  { id: "text", label: "Texte" },
  { id: "dropdown", label: "Dropdown" },
  { id: "checkbox", label: "Checkbox" },
  { id: "color", label: "Color Picker" },
] as const;

export type OptionFieldType = (typeof OPTION_FIELD_TYPES)[number]["id"];

export type OptionSet = StoredOptionSet;

function variantField(labels: string[]) {
  return { ...defaultField("dropdown"), choices: labels.map((label) => ({ label, extra: 0 })) };
}

export const PRODUCT_MOCKUPS = [
  { id: "tee", label: "T-shirt", src: "/products/tee-photo.png", x: 0.32, y: 0.28, w: 0.36, h: 0.34 },
  { id: "hoodie", label: "Hoodie", src: "/products/hoodie-photo.png", x: 0.32, y: 0.3, w: 0.36, h: 0.32 },
  { id: "mug", label: "Mug", src: "/products/mug-photo.png", x: 0.25, y: 0.42, w: 0.43, h: 0.25 },
  { id: "tumbler", label: "Gobelet isotherme", src: "/products/tumbler-photo.png", x: 0.29, y: 0.32, w: 0.42, h: 0.48 },
  { id: "flower-pot", label: "Pot de fleurs", src: "/products/flower-pot-photo.png", x: 0.23, y: 0.61, w: 0.54, h: 0.24 },
  { id: "tote", label: "Tote bag", src: "/products/tote-photo.png", x: 0.23, y: 0.4, w: 0.54, h: 0.4 },
  { id: "case", label: "Coque téléphone", src: "/products/phone-case-photo.png", x: 0.3, y: 0.36, w: 0.4, h: 0.46 },
  { id: "keychain", label: "Porte-clés", src: "/products/keychain-photo.png", x: 0.37, y: 0.51, w: 0.26, h: 0.28 },
  { id: "necklace", label: "Necklace", src: "/products/necklace-transparent.png", x: 0.30, y: 0.43, w: 0.40, h: 0.30 },
  { id: "cap", label: "Casquette", src: "/products/cap-photo.png", x: 0.24, y: 0.28, w: 0.52, h: 0.34 },
  { id: "bottle", label: "Gourde", src: "/products/bottle-photo.png", x: 0.33, y: 0.28, w: 0.34, h: 0.52 },
  { id: "pillow", label: "Coussin", src: "/products/pillow-photo.png", x: 0.16, y: 0.16, w: 0.68, h: 0.68 },
] as const;

export type MerchantOrderStatus = "pending" | "downloaded";
export type MerchantChannel = "shopify" | "tiktok" | "walmart" | "etsy";

export type MerchantOrder = {
  id: string;
  customer: string;
  date: string;
  dateLabel: string;
  channel: MerchantChannel;
  status: MerchantOrderStatus;
  fileName: string;
};

export type ChannelCard = {
  id: MerchantChannel;
  name: string;
  connected: boolean;
  orders: number;
};

export const MERCHANT_PROFILE = {
  name: "Boutique Test",
  email: "client@test.local",
  tenantId: "tenant-demo",
  plan: "Starter",
  widgetApiKey: "crafly_live_tenant-demo_sk_8f3a21c9",
  ordersThisMonth: 42,
  ordersQuota: 300,
  filesToDownload: 5,
} as const;

export const OPTION_SETS: OptionSet[] = [
  {
    id: "os-hoodie",
    name: "Hoodie personnalisé",
    fieldTypes: ["image", "text", "color", "dropdown"],
    fields: [defaultField("image"), defaultField("text"), defaultField("color"), variantField(["S", "M", "L", "XL"])],
    createdAt: "2026-09-14T10:00:00.000Z",
    createdAtLabel: "14 sept. 2026",
    active: true,
    sku: "HOODIE-PHOTO-01",
    mockupSrc: "/products/hoodie-photo.png",
    printX: 0.25,
    printY: 0.18,
    printW: 0.5,
    printH: 0.64,
    ...OPTION_SET_EXTRAS,
  },
  {
    id: "os-mug",
    name: "Mug photo",
    fieldTypes: ["image", "text", "dropdown"],
    fields: [
      defaultField("image"),
      defaultField("text"),
      { ...defaultField("dropdown"), choices: [{ label: "11 oz", extra: 0 }, { label: "15 oz", extra: 4 }] },
    ],
    createdAt: "2026-10-02T08:30:00.000Z",
    createdAtLabel: "2 oct. 2026",
    active: true,
    sku: "MUG-PHOTO-01",
    mockupSrc: "/products/mug-photo.png",
    printX: 0.14,
    printY: 0.19,
    printW: 0.58,
    printH: 0.69,
    ...OPTION_SET_EXTRAS,
    extraBack: 0,
    extraSleeve: 0,
  },
  {
    id: "os-tumbler",
    name: "Gobelet isotherme personnalisé",
    fieldTypes: ["image", "text", "color", "dropdown"],
    fields: [defaultField("image"), defaultField("text"), defaultField("color"), variantField(["20 oz", "30 oz"])],
    createdAt: "2026-12-11T09:00:00.000Z",
    createdAtLabel: "11 déc. 2026",
    active: true,
    sku: "TUMBLER-PERSONALISE-01",
    mockupSrc: "/products/tumbler-photo.png",
    printX: 0.29,
    printY: 0.27,
    printW: 0.42,
    printH: 0.64,
    ...OPTION_SET_EXTRAS,
  },
  {
    id: "os-flower-pot",
    name: "Pot de fleurs personnalisé",
    fieldTypes: ["image", "text", "color", "dropdown"],
    fields: [defaultField("image"), defaultField("text"), defaultField("color"), variantField(["Petit", "Moyen", "Grand"])],
    createdAt: "2026-12-11T09:00:00.000Z",
    createdAtLabel: "11 déc. 2026",
    active: true,
    sku: "FLOWER-POT-PERSONALISE-01",
    mockupSrc: "/products/flower-pot-photo.png",
    printX: 0.23,
    printY: 0.61,
    printW: 0.54,
    printH: 0.24,
    ...OPTION_SET_EXTRAS,
  },
  {
    id: "os-cap",
    name: "Casquette personnalisée",
    fieldTypes: ["image", "text", "color", "dropdown"],
    fields: [defaultField("image"), defaultField("text"), defaultField("color"), variantField(["Adulte", "Enfant"])],
    createdAt: "2026-12-11T09:00:00.000Z",
    createdAtLabel: "11 déc. 2026",
    active: true,
    sku: "CAP-PERSONNALISEE-01",
    mockupSrc: "/products/cap-photo.png",
    printX: 0.24,
    printY: 0.28,
    printW: 0.52,
    printH: 0.34,
    ...OPTION_SET_EXTRAS,
  },
  {
    id: "os-bottle",
    name: "Gourde personnalisée",
    fieldTypes: ["image", "text", "color", "dropdown"],
    fields: [defaultField("image"), defaultField("text"), defaultField("color"), variantField(["500 ml", "750 ml", "1 L"])],
    createdAt: "2026-12-11T09:00:00.000Z",
    createdAtLabel: "11 déc. 2026",
    active: true,
    sku: "BOTTLE-PERSONNALISEE-01",
    mockupSrc: "/products/bottle-photo.png",
    printX: 0.33,
    printY: 0.28,
    printW: 0.34,
    printH: 0.52,
    ...OPTION_SET_EXTRAS,
  },
  {
    id: "os-pillow",
    name: "Coussin personnalisé",
    fieldTypes: ["image", "text", "color", "dropdown"],
    fields: [defaultField("image"), defaultField("text"), defaultField("color"), variantField(["40 × 40 cm", "45 × 45 cm", "50 × 50 cm"])],
    createdAt: "2026-12-11T09:00:00.000Z",
    createdAtLabel: "11 déc. 2026",
    active: true,
    sku: "PILLOW-PERSONNALISE-01",
    mockupSrc: "/products/pillow-photo.png",
    printX: 0.16,
    printY: 0.16,
    printW: 0.68,
    printH: 0.68,
    ...OPTION_SET_EXTRAS,
  },
  {
    id: "os-tote",
    name: "Tote bag personnalisé",
    fieldTypes: ["image", "text", "checkbox", "dropdown"],
    fields: [defaultField("image"), defaultField("text"), defaultField("checkbox"), variantField(["Standard", "Grand format"])],
    createdAt: "2026-08-21T15:00:00.000Z",
    createdAtLabel: "21 août 2026",
    active: true,
    sku: "TOTE-01",
    mockupSrc: "/products/tote-photo.png",
    printX: 0.23,
    printY: 0.4,
    printW: 0.54,
    printH: 0.4,
    ...OPTION_SET_EXTRAS,
  },
  {
    id: "os-tee",
    name: "T-shirt personnalisé",
    fieldTypes: ["image", "text", "color", "dropdown"],
    fields: [defaultField("image"), defaultField("text"), defaultField("color"), variantField(["XS", "S", "M", "L", "XL"])],
    createdAt: "2026-10-18T09:00:00.000Z",
    createdAtLabel: "18 oct. 2026",
    active: true,
    sku: "TEE-PERSONALISE-01",
    mockupSrc: "/products/tee-photo.png",
    printX: 0.25,
    printY: 0.17,
    printW: 0.5,
    printH: 0.66,
    ...OPTION_SET_EXTRAS,
  },
  {
    id: "os-case",
    name: "Coque de téléphone",
    fieldTypes: ["image", "text", "color", "dropdown"],
    fields: [defaultField("image"), defaultField("text"), defaultField("color"), variantField(["iPhone 15", "iPhone 16", "iPhone 17"])],
    createdAt: "2026-10-19T09:00:00.000Z",
    createdAtLabel: "19 oct. 2026",
    active: true,
    sku: "CASE-PHOTO-01",
    mockupSrc: "/products/phone-case-photo.png",
    printX: 0.3,
    printY: 0.36,
    printW: 0.4,
    printH: 0.46,
    ...OPTION_SET_EXTRAS,
  },
  {
    id: "os-keychain",
    name: "Porte-clés personnalisé",
    fieldTypes: ["image", "text", "color", "dropdown"],
    fields: [defaultField("image"), defaultField("text"), defaultField("color"), variantField(["Petit", "Grand"])],
    createdAt: "2026-10-20T09:00:00.000Z",
    createdAtLabel: "20 oct. 2026",
    active: true,
    sku: "KEYCHAIN-PHOTO-01",
    mockupSrc: "/products/keychain-photo.png",
    printX: 0.37,
    printY: 0.51,
    printW: 0.26,
    printH: 0.28,
    ...OPTION_SET_EXTRAS,
  },
  {
    id: "os-necklace",
    name: "Personalized necklace",
    fieldTypes: ["text", "color"],
    fields: [defaultField("text"), defaultField("color")],
    createdAt: "2026-12-22T09:00:00.000Z",
    createdAtLabel: "Dec 22, 2026",
    active: true,
    sku: "NECKLACE-GOLD-01",
    mockupSrc: "/products/necklace-transparent.png",
    printX: 0.30, printY: 0.43, printW: 0.40, printH: 0.30,
    ...OPTION_SET_EXTRAS,
  },
];

export const MERCHANT_ORDERS: MerchantOrder[] = [
  {
    id: "CMD-1042",
    customer: "Léa Martin",
    date: "2026-10-22T14:12:00.000Z",
    dateLabel: "22 oct. 2026",
    channel: "shopify",
    status: "pending",
    fileName: "CMD-1042-hoodie.png",
  },
  {
    id: "CMD-1041",
    customer: "Hugo Bernard",
    date: "2026-10-21T09:40:00.000Z",
    dateLabel: "21 oct. 2026",
    channel: "shopify",
    status: "downloaded",
    fileName: "CMD-1041-mug.png",
  },
  {
    id: "CMD-1038",
    customer: "Sofia Nguyen",
    date: "2026-10-18T18:05:00.000Z",
    dateLabel: "18 oct. 2026",
    channel: "tiktok",
    status: "pending",
    fileName: "CMD-1038-tote.png",
  },
  {
    id: "CMD-1035",
    customer: "Noah Petit",
    date: "2026-10-12T11:20:00.000Z",
    dateLabel: "12 oct. 2026",
    channel: "shopify",
    status: "downloaded",
    fileName: "CMD-1035-hoodie.png",
  },
  {
    id: "CMD-1029",
    customer: "Emma Rossi",
    date: "2026-10-04T16:48:00.000Z",
    dateLabel: "4 oct. 2026",
    channel: "walmart",
    status: "pending",
    fileName: "CMD-1029-mug.png",
  },
];

export const CHANNELS: ChannelCard[] = [
  { id: "shopify", name: "Shopify", connected: true, orders: 38 },
  { id: "tiktok", name: "TikTok Shop", connected: false, orders: 3 },
  { id: "walmart", name: "Walmart", connected: false, orders: 1 },
];

export const WIDGET_SNIPPET = `<script
  src="https://customifypro.com/widget.js"
  data-tenant="${MERCHANT_PROFILE.tenantId}"
  data-key="${MERCHANT_PROFILE.widgetApiKey}"
  data-tenant="${MERCHANT_PROFILE.tenantId}"
  async
></script>`;

export function activeOptionSetCount(sets: OptionSet[]) {
  return sets.filter((set) => set.active).length;
}

export function recentOrders(orders: MerchantOrder[] = MERCHANT_ORDERS, limit = 3) {
  return orders.slice(0, limit);
}
