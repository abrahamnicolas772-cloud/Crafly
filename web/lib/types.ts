export type MerchantUser = {
  id: string;
  email: string;
  role: string;
  tenant_id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  avatar_url?: string | null;
};

export type OrderStatus =
  | "received"
  | "customizing"
  | "ready"
  | "sent_to_workshop"
  | "fulfilled"
  | "error";

export type Customization = {
  id: string;
  product_id?: string | null;
  customer_text: string | null;
  font: string | null;
  extra: {
    imageUrl?: string;
    extraFields?: Record<string, string>;
    quantity?: number;
    textX?: number;
    textY?: number;
    productionFiles?: import("@/components/studio/production-export").ProductionFile[];
  } | null;
  product_title: string | null;
  status: string;
};

export type OrderLineItem = {
  externalProductId?: string;
  productTitle?: string;
  quantity?: number;
  customization?: {
    text?: string;
    font?: string;
    imageUrl?: string;
    extraFields?: Record<string, string>;
  };
};

export type Order = {
  id: string;
  platform: string;
  external_order_id: string;
  status: OrderStatus;
  marketplace_status?: string | null;
  production_review?: "pending" | "approved" | "changes_requested";
  production_review_note?: string | null;
  production_reviewed_at?: string | null;
  customer_name?: string;
  customer_email: string | null;
  line_items?: OrderLineItem[];
  placed_at: string;
  placed_label?: string;
  created_at: string;
  customizations: Customization[] | null;
};
