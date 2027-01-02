import { AppError } from "../../errors.js";
import { persistNormalizedOrder } from "../shopify/ingest.js";
import type { NormalizedOrder } from "../types.js";
import { etsyRequest, type EtsyCredentials } from "./oauth.js";

type EtsyReceipt = {
  receipt_id?: number;
  create_timestamp?: number;
  is_paid?: boolean;
  is_canceled?: boolean;
  transactions?: Array<{
    transaction_id?: number;
    listing_id?: number;
    title?: string;
    quantity?: number;
    personalization?: string;
    variations?: Array<{ formatted_name?: string; formatted_value?: string }>;
  }>;
};

export async function syncRecentEtsyOrders(tenantId: string, credentials: EtsyCredentials) {
  const query = new URLSearchParams({ limit: "50", offset: "0", was_paid: "true", was_canceled: "false" });
  const response = await etsyRequest<{ results?: EtsyReceipt[] }>(
    `shops/${encodeURIComponent(credentials.shopId)}/receipts`, credentials.accessToken, query,
  );
  let synced = 0;
  for (const receipt of (response.results ?? []).slice(0, 50)) {
    const normalized = normalizeEtsyReceipt(receipt);
    if (!normalized) continue;
    try {
      await persistNormalizedOrder(tenantId, normalized, "etsy");
      synced += 1;
    } catch (error) {
      if (error instanceof AppError && error.code === "QUOTA_EXCEEDED") return synced;
      throw error;
    }
  }
  return synced;
}

export function normalizeEtsyReceipt(receipt: EtsyReceipt): NormalizedOrder | null {
  if (!receipt.receipt_id) return null;
  const lineItems = (receipt.transactions ?? []).map((transaction) => ({
    externalProductId: String(transaction.listing_id ?? transaction.transaction_id ?? ""),
    productTitle: transaction.title || undefined,
    quantity: Number.isFinite(Number(transaction.quantity)) && Number(transaction.quantity) > 0 ? Number(transaction.quantity) : 1,
    customization: {
      text: transaction.personalization || undefined,
      extraFields: transaction.variations?.length
        ? Object.fromEntries(transaction.variations.flatMap((variation) => variation.formatted_name ? [[variation.formatted_name, variation.formatted_value ?? ""]] : []))
        : undefined,
    },
  }));
  return {
    externalOrderId: String(receipt.receipt_id),
    customerEmail: "",
    placedAt: receipt.create_timestamp ? new Date(receipt.create_timestamp * 1000) : undefined,
    marketplaceStatus: receipt.is_canceled ? "CANCELED" : receipt.is_paid ? "PAID" : "OPEN",
    lineItems,
    raw: { receiptId: String(receipt.receipt_id), marketplaceStatus: receipt.is_canceled ? "CANCELED" : receipt.is_paid ? "PAID" : "OPEN", lineItems },
  };
}
