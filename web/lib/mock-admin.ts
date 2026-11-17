export const ADMIN_PLANS = ["Starter", "Pro", "Scale"] as const;
export type AdminPlan = (typeof ADMIN_PLANS)[number];

export const MERCHANT_STATUSES = ["active", "suspended", "trial"] as const;
export type MerchantStatus = (typeof MERCHANT_STATUSES)[number];

export const SUB_STATUSES = ["active", "past_due", "canceled"] as const;
export type SubscriptionStatus = (typeof SUB_STATUSES)[number];

export type AdminMerchant = {
  id: string;
  name: string;
  email: string;
  plan: AdminPlan;
  status: MerchantStatus;
  signedUpAt: string;
  signedUpLabel: string;
  mrr: number;
  ordersProcessed: number;
  channels: Array<{ id: string; name: string; connected: boolean }>;
  invoices: Array<{ id: string; date: string; dateLabel: string; amount: number; status: "paid" | "failed" | "open" }>;
};

export type AdminSubscription = {
  id: string;
  merchantId: string;
  merchantName: string;
  plan: AdminPlan;
  amount: number;
  status: SubscriptionStatus;
  nextBillingAt: string;
  nextBillingLabel: string;
};

export const ADMIN_KPI = {
  mrr: 12400,
  mrrGrowth: 12,
  activeMerchants: 87,
  churn: 1.2,
  ordersThisMonth: 1248,
} as const;

export const MRR_SERIES = [
  { month: "Nov", mrr: 8200 },
  { month: "Déc", mrr: 8600 },
  { month: "Jan", mrr: 9100 },
  { month: "Fév", mrr: 9400 },
  { month: "Mar", mrr: 9800 },
  { month: "Avr", mrr: 10200 },
  { month: "Mai", mrr: 10500 },
  { month: "Juin", mrr: 10800 },
  { month: "Juil", mrr: 11100 },
  { month: "Août", mrr: 11400 },
  { month: "Sep", mrr: 11900 },
  { month: "Oct", mrr: 12400 },
] as const;

export const PLAN_SPLIT = [
  { name: "Starter", value: 51 },
  { name: "Pro", value: 28 },
  { name: "Scale", value: 8 },
] as const;

export const ADMIN_ALERTS = [
  {
    id: "alert-quota",
    title: "Quota proche",
    body: "Print Atelier a atteint 92 % de son quota Starter (276/300).",
    tone: "warn" as const,
  },
  {
    id: "alert-pay",
    title: "Paiement échoué",
    body: "Nordik Goods — facture inv_8f21 refusée le 18 oct. 2026.",
    tone: "danger" as const,
  },
] as const;

export const ADMIN_MERCHANTS: AdminMerchant[] = [
  {
    id: "m-boutique-test",
    name: "Boutique Test",
    email: "client@test.local",
    plan: "Starter",
    status: "active",
    signedUpAt: "2026-03-12T10:00:00.000Z",
    signedUpLabel: "12 mars 2026",
    mrr: 29,
    ordersProcessed: 142,
    channels: [
      { id: "shopify", name: "Shopify", connected: true },
      { id: "tiktok", name: "TikTok Shop", connected: false },
      { id: "walmart", name: "Walmart", connected: false },
    ],
    invoices: [
      { id: "inv_1042", date: "2026-10-01T08:00:00.000Z", dateLabel: "1 oct. 2026", amount: 29, status: "paid" },
      { id: "inv_1031", date: "2026-09-01T08:00:00.000Z", dateLabel: "1 sept. 2026", amount: 29, status: "paid" },
    ],
  },
  {
    id: "m-print-atelier",
    name: "Print Atelier",
    email: "hello@printatelier.co",
    plan: "Starter",
    status: "active",
    signedUpAt: "2026-01-08T09:00:00.000Z",
    signedUpLabel: "8 janv. 2026",
    mrr: 29,
    ordersProcessed: 276,
    channels: [
      { id: "shopify", name: "Shopify", connected: true },
      { id: "tiktok", name: "TikTok Shop", connected: true },
      { id: "walmart", name: "Walmart", connected: false },
    ],
    invoices: [
      { id: "inv_2044", date: "2026-10-01T08:00:00.000Z", dateLabel: "1 oct. 2026", amount: 29, status: "paid" },
    ],
  },
  {
    id: "m-nordik",
    name: "Nordik Goods",
    email: "billing@nordik.goods",
    plan: "Pro",
    status: "active",
    signedUpAt: "2025-11-20T14:00:00.000Z",
    signedUpLabel: "20 nov. 2025",
    mrr: 89,
    ordersProcessed: 410,
    channels: [
      { id: "shopify", name: "Shopify", connected: true },
      { id: "tiktok", name: "TikTok Shop", connected: false },
      { id: "walmart", name: "Walmart", connected: true },
    ],
    invoices: [
      { id: "inv_8f21", date: "2026-10-18T08:00:00.000Z", dateLabel: "18 oct. 2026", amount: 89, status: "failed" },
      { id: "inv_8e10", date: "2026-09-18T08:00:00.000Z", dateLabel: "18 sept. 2026", amount: 89, status: "paid" },
    ],
  },
  {
    id: "m-casa",
    name: "Casa Linens",
    email: "ops@casalinens.es",
    plan: "Scale",
    status: "active",
    signedUpAt: "2025-06-02T11:00:00.000Z",
    signedUpLabel: "2 juin 2025",
    mrr: 249,
    ordersProcessed: 980,
    channels: [
      { id: "shopify", name: "Shopify", connected: true },
      { id: "tiktok", name: "TikTok Shop", connected: true },
      { id: "walmart", name: "Walmart", connected: true },
    ],
    invoices: [
      { id: "inv_s90", date: "2026-10-05T08:00:00.000Z", dateLabel: "5 oct. 2026", amount: 249, status: "paid" },
    ],
  },
  {
    id: "m-velvet",
    name: "Velvet Press",
    email: "team@velvetpress.io",
    plan: "Pro",
    status: "trial",
    signedUpAt: "2026-10-09T16:00:00.000Z",
    signedUpLabel: "9 oct. 2026",
    mrr: 0,
    ordersProcessed: 12,
    channels: [
      { id: "shopify", name: "Shopify", connected: true },
      { id: "tiktok", name: "TikTok Shop", connected: false },
      { id: "walmart", name: "Walmart", connected: false },
    ],
    invoices: [{ id: "inv_t01", date: "2026-10-09T16:00:00.000Z", dateLabel: "9 oct. 2026", amount: 0, status: "open" }],
  },
  {
    id: "m-oak",
    name: "Oak & Thread",
    email: "hi@oakandthread.com",
    plan: "Starter",
    status: "suspended",
    signedUpAt: "2026-04-22T10:00:00.000Z",
    signedUpLabel: "22 avr. 2026",
    mrr: 0,
    ordersProcessed: 54,
    channels: [
      { id: "shopify", name: "Shopify", connected: false },
      { id: "tiktok", name: "TikTok Shop", connected: false },
      { id: "walmart", name: "Walmart", connected: false },
    ],
    invoices: [
      { id: "inv_oak2", date: "2026-08-01T08:00:00.000Z", dateLabel: "1 août 2026", amount: 29, status: "failed" },
    ],
  },
  {
    id: "m-lumen",
    name: "Lumen Gifts",
    email: "pay@lumengifts.fr",
    plan: "Pro",
    status: "active",
    signedUpAt: "2026-02-14T12:00:00.000Z",
    signedUpLabel: "14 févr. 2026",
    mrr: 89,
    ordersProcessed: 301,
    channels: [
      { id: "shopify", name: "Shopify", connected: true },
      { id: "tiktok", name: "TikTok Shop", connected: true },
      { id: "walmart", name: "Walmart", connected: false },
    ],
    invoices: [
      { id: "inv_lu10", date: "2026-10-14T08:00:00.000Z", dateLabel: "14 oct. 2026", amount: 89, status: "paid" },
    ],
  },
  {
    id: "m-harbor",
    name: "Harbor Supply",
    email: "finance@harborsupply.co",
    plan: "Scale",
    status: "active",
    signedUpAt: "2025-09-30T09:00:00.000Z",
    signedUpLabel: "30 sept. 2025",
    mrr: 249,
    ordersProcessed: 1204,
    channels: [
      { id: "shopify", name: "Shopify", connected: true },
      { id: "tiktok", name: "TikTok Shop", connected: false },
      { id: "walmart", name: "Walmart", connected: true },
    ],
    invoices: [
      { id: "inv_hb8", date: "2026-10-01T08:00:00.000Z", dateLabel: "1 oct. 2026", amount: 249, status: "paid" },
    ],
  },
];

export const ADMIN_SUBSCRIPTIONS: AdminSubscription[] = [
  { id: "sub_bt", merchantId: "m-boutique-test", merchantName: "Boutique Test", plan: "Starter", amount: 29, status: "active", nextBillingAt: "2026-11-01T08:00:00.000Z", nextBillingLabel: "1 nov. 2026" },
  { id: "sub_pa", merchantId: "m-print-atelier", merchantName: "Print Atelier", plan: "Starter", amount: 29, status: "active", nextBillingAt: "2026-11-01T08:00:00.000Z", nextBillingLabel: "1 nov. 2026" },
  { id: "sub_ng", merchantId: "m-nordik", merchantName: "Nordik Goods", plan: "Pro", amount: 89, status: "past_due", nextBillingAt: "2026-10-18T08:00:00.000Z", nextBillingLabel: "18 oct. 2026" },
  { id: "sub_cl", merchantId: "m-casa", merchantName: "Casa Linens", plan: "Scale", amount: 249, status: "active", nextBillingAt: "2026-11-05T08:00:00.000Z", nextBillingLabel: "5 nov. 2026" },
  { id: "sub_vp", merchantId: "m-velvet", merchantName: "Velvet Press", plan: "Pro", amount: 89, status: "active", nextBillingAt: "2026-11-09T08:00:00.000Z", nextBillingLabel: "9 nov. 2026" },
  { id: "sub_oak", merchantId: "m-oak", merchantName: "Oak & Thread", plan: "Starter", amount: 29, status: "canceled", nextBillingAt: "2026-08-01T08:00:00.000Z", nextBillingLabel: "—" },
  { id: "sub_lu", merchantId: "m-lumen", merchantName: "Lumen Gifts", plan: "Pro", amount: 89, status: "active", nextBillingAt: "2026-11-14T08:00:00.000Z", nextBillingLabel: "14 nov. 2026" },
  { id: "sub_hb", merchantId: "m-harbor", merchantName: "Harbor Supply", plan: "Scale", amount: 249, status: "active", nextBillingAt: "2026-11-01T08:00:00.000Z", nextBillingLabel: "1 nov. 2026" },
];

export const RECENT_MERCHANTS = ADMIN_MERCHANTS.slice(0, 5);

export function getAdminMerchant(id: string) {
  return ADMIN_MERCHANTS.find((item) => item.id === id) ?? null;
}

export const STATUS_LABEL: Record<MerchantStatus, string> = {
  active: "Actif",
  suspended: "Suspendu",
  trial: "Essai",
};

export const SUB_STATUS_LABEL: Record<SubscriptionStatus, string> = {
  active: "Actif",
  past_due: "Impayé",
  canceled: "Annulé",
};
