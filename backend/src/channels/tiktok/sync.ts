import { AppError } from "../../errors.js";
import type { NormalizedOrder } from "../types.js";
import { persistNormalizedOrder } from "../shopify/ingest.js";
import { callTikTokShopApi } from "./client.js";
import type { TikTokCredentials, TikTokShop } from "./oauth.js";

const MAX_SYNCED_ORDERS = 50;
const PAGE_SIZE = 20;
const ORDER_LIST_PATH = "/order/202309/orders/search";
const ORDER_DETAILS_PATH = "/order/202309/orders";

type OrderListEnvelope = {
  code?: number;
  message?: string;
  data?: { orders?: Array<{ id: string; order_status?: string }>; next_page_token?: string };
};

type OrderDetailsEnvelope = {
  code?: number;
  message?: string;
  data?: { orders?: Array<Record<string, unknown>> };
};

export async function syncRecentTikTokOrders(tenantId: string, credentials: TikTokCredentials) {
  let synced = 0;
  for (const shop of credentials.shops) {
    let pageToken = "";
    const rangeEnd = Math.floor(Date.now() / 1000);
    // Reconcile by update time so manual syncs can refresh older orders whose status changed recently.
    const rangeBody = { update_time_ge: rangeEnd - 30 * 24 * 60 * 60, update_time_lt: rangeEnd };
    do {
      const list = await callTikTokShopApi<OrderListEnvelope>({
        path: ORDER_LIST_PATH,
        method: "POST",
        accessToken: credentials.accessToken,
        query: {
          shop_cipher: shop.cipher,
          page_size: PAGE_SIZE.toString(),
          sort_field: "update_time",
          sort_order: "DESC",
          ...(pageToken ? { page_token: pageToken } : {}),
        },
        body: rangeBody,
      });
      const eligibleIds = (list.data?.orders ?? [])
        .filter((order) => order.id && String(order.order_status ?? "").toUpperCase() !== "UNPAID")
        .map((order) => String(order.id));

      for (let index = 0; index < eligibleIds.length && synced < MAX_SYNCED_ORDERS; index += 20) {
        const ids = eligibleIds.slice(index, index + 20);
        const details = await getTikTokOrderDetails(credentials.accessToken, shop, ids);
        for (const rawOrder of details) {
          const normalized = normalizeTikTokOrder(rawOrder);
          if (!normalized || normalized.marketplaceStatus === "UNPAID") continue;
          try {
            await persistNormalizedOrder(tenantId, normalized, "tiktok");
            synced += 1;
          } catch (error) {
            if (error instanceof AppError && error.code === "QUOTA_EXCEEDED") return synced;
            throw error;
          }
          if (synced >= MAX_SYNCED_ORDERS) break;
        }
      }

      pageToken = list.data?.next_page_token ?? "";
    } while (pageToken && synced < MAX_SYNCED_ORDERS);
    if (synced >= MAX_SYNCED_ORDERS) break;
  }
  return synced;
}

export async function getTikTokOrderDetails(accessToken: string, shop: TikTokShop, ids: string[]) {
  if (!ids.length) return [];
  const result = await callTikTokShopApi<OrderDetailsEnvelope>({
    path: ORDER_DETAILS_PATH,
    accessToken,
    query: { shop_cipher: shop.cipher, ids: ids.join(",") },
  });
  return result.data?.orders ?? [];
}

export function normalizeTikTokOrder(order: Record<string, unknown>): NormalizedOrder | null {
  const id = String(order.id ?? order.order_id ?? "");
  if (!id) return null;
  const status = String(order.order_status ?? "UNKNOWN").toUpperCase();
  const rawLineItems = Array.isArray(order.line_items) ? order.line_items : [];
  const lineItems = rawLineItems.map((value) => {
    const item = asRecord(value) ?? {};
    const attributes = readCustomizationAttributes(item);
    const extraFields = { ...attributes };
    const text = findField(attributes, ["text", "custom_text", "personalization"]);
    const font = findField(attributes, ["font", "font_style"]);
    const imageUrl = findField(attributes, ["imageurl", "image_url", "custom_image"]);
    for (const key of ["text", "custom_text", "personalization", "font", "font_style", "imageurl", "image_url", "custom_image"]) delete extraFields[key];
    return {
      externalProductId: String(item.sku_id ?? item.product_id ?? item.seller_sku ?? ""),
      productTitle: String(item.product_name ?? item.sku_name ?? "") || undefined,
      quantity: Number(item.quantity ?? 1) || 1,
      customization: {
        text,
        font,
        imageUrl,
        extraFields: Object.keys(extraFields).length ? extraFields : undefined,
      },
    };
  });

  // Deliberately retain only production fields; order details may include buyer contact/address PII.
  const safeRaw = {
    id,
    order_status: status,
    create_time: order.create_time,
    line_items: lineItems.map((item) => ({
      product_id: item.externalProductId,
      title: item.productTitle,
      quantity: item.quantity,
      properties: {
        text: item.customization.text,
        font: item.customization.font,
        image_url: item.customization.imageUrl,
        ...(item.customization.extraFields ?? {}),
      },
    })),
  };
  const seconds = Number(order.create_time);
  return {
    externalOrderId: id,
    customerEmail: "",
    placedAt: Number.isFinite(seconds) && seconds > 0 ? new Date(seconds * 1000) : undefined,
    marketplaceStatus: status,
    lineItems,
    raw: safeRaw,
  };
}

function readCustomizationAttributes(item: Record<string, unknown>) {
  const out: Record<string, string> = {};
  const candidates = [item.customization, item.customization_info, item.custom_options, item.sku_customization, item.seller_customization];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      for (const entry of candidate) {
        const row = asRecord(entry);
        if (!row) continue;
        const key = String(row.name ?? row.key ?? row.label ?? "");
        const value = row.value;
        if (key && value != null && (typeof value === "string" || typeof value === "number")) out[key.toLowerCase()] = String(value);
      }
    } else {
      const record = asRecord(candidate);
      if (!record) continue;
      for (const [key, value] of Object.entries(record)) {
        if (value != null && (typeof value === "string" || typeof value === "number")) out[key.toLowerCase()] = String(value);
      }
    }
  }
  return out;
}

function findField(values: Record<string, string>, names: string[]) {
  for (const name of names) if (values[name]) return values[name];
  return undefined;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
