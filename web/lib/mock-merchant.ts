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

export type MerchantOrderStatus = "pending" | "downloaded";
export type MerchantChannel = "shopify" | "tiktok" | "walmart";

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
    fieldTypes: ["image", "text", "color"],
    fields: [defaultField("image"), defaultField("text"), defaultField("color")],
    createdAt: "2026-09-14T10:00:00.000Z",
    createdAtLabel: "14 sept. 2026",
    active: true,
    sku: "HOODIE-PHOTO-01",
    mockupSrc: "/products/tee.svg",
    printX: 0.28,
    printY: 0.3,
    printW: 0.22,
    printH: 0.28,
    ...OPTION_SET_EXTRAS,
  },
  {
    id: "os-mug",
    name: "Mug photo",
    fieldTypes: ["image", "text", "dropdown"],
    fields: [defaultField("image"), defaultField("text"), defaultField("dropdown")],
    createdAt: "2026-10-02T08:30:00.000Z",
    createdAtLabel: "2 oct. 2026",
    active: true,
    sku: "MUG-PHOTO-01",
    mockupSrc: "/products/tee.svg",
    printX: 0.32,
    printY: 0.34,
    printW: 0.18,
    printH: 0.2,
    ...OPTION_SET_EXTRAS,
    extraBack: 0,
    extraSleeve: 0,
  },
  {
    id: "os-tote",
    name: "Tote bag (brouillon)",
    fieldTypes: ["text", "checkbox"],
    fields: [defaultField("text"), defaultField("checkbox")],
    createdAt: "2026-08-21T15:00:00.000Z",
    createdAtLabel: "21 août 2026",
    active: false,
    sku: "TOTE-01",
    mockupSrc: "/products/tee.svg",
    printX: 0.25,
    printY: 0.28,
    printW: 0.3,
    printH: 0.32,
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
  src="https://cdn.crafly.app/widget.js"
  data-tenant="${MERCHANT_PROFILE.tenantId}"
  data-key="${MERCHANT_PROFILE.widgetApiKey}"
  async
></script>`;

export function activeOptionSetCount(sets: OptionSet[]) {
  return sets.filter((set) => set.active).length;
}

export function recentOrders(orders: MerchantOrder[] = MERCHANT_ORDERS, limit = 3) {
  return orders.slice(0, limit);
}
