export type ChannelId = "shopify" | "tiktok" | "walmart";

export interface NormalizedOrder {
  externalOrderId: string;
  customerEmail: string;
  lineItems: Array<{
    externalProductId: string;
    quantity: number;
    customization: { text?: string; font?: string; imageUrl?: string; extraFields?: Record<string, string> };
  }>;
  raw: unknown;
}

export interface ChannelAdapter {
  id: ChannelId;
  buildAuthUrl(tenantId: string, state: string): string;
  handleCallback(code: string, tenantId: string): Promise<{ credentials: Record<string, unknown>; shop?: string }>;
  verifyWebhook(headers: Record<string, string | undefined>, rawBody: Buffer): boolean;
  parseOrder(payload: unknown): NormalizedOrder | null;
  disconnect(tenantId: string): Promise<void>;
}
