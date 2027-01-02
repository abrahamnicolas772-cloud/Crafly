export type ChannelId = "shopify" | "tiktok" | "walmart" | "etsy";

export interface NormalizedOrder {
  externalOrderId: string;
  customerEmail: string;
  placedAt?: Date;
  marketplaceStatus?: string;
  lineItems: Array<{
    externalProductId: string;
    productTitle?: string;
    quantity: number;
    customization: { text?: string; font?: string; imageUrl?: string; extraFields?: Record<string, string> };
  }>;
  raw: unknown;
}

export interface ChannelAdapter {
  id: ChannelId;
  buildAuthUrl(tenantId: string, state: string): string;
  handleCallback(code: string, tenantId: string, sellerId?: string): Promise<{ credentials: Record<string, unknown>; shop?: string; importedOrders?: number; warnings?: string[] }>;
  verifyWebhook(headers: Record<string, string | undefined>, rawBody: Buffer): boolean;
  parseOrder(payload: unknown): NormalizedOrder | null;
  disconnect(tenantId: string): Promise<void>;
}
