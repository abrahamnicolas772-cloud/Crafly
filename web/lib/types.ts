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
  customer_text: string | null;
  font: string | null;
  extra: {
    imageUrl?: string;
    textX?: number;
    textY?: number;
  } | null;
  product_title: string | null;
  status: string;
};

export type Order = {
  id: string;
  platform: string;
  external_order_id: string;
  status: OrderStatus;
  customer_name: string;
  customer_email: string | null;
  placed_at: string;
  placed_label: string;
  created_at: string;
  customizations: Customization[] | null;
};
