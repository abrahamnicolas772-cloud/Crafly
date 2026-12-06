import { randomUUID } from "node:crypto";
import { AppError } from "../../errors.js";
import { env } from "../../env.js";
import { persistNormalizedOrder } from "../shopify/ingest.js";
import type { NormalizedOrder } from "../types.js";
import type { WalmartCredentials } from "./oauth.js";

const MAX_IMPORT = 50;

type WalmartOrdersResponse = {
  list?: { elements?: { order?: Array<Record<string, unknown>> } };
};

export async function syncRecentWalmartOrders(tenantId: string, credentials: WalmartCredentials) {
  const query = new URLSearchParams({
    limit: String(MAX_IMPORT),
    productInfo: "false",
    createdStartDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    createdEndDate: new Date().toISOString(),
  });
  const headers: Record<string, string> = {
    Accept: "application/json",
    "WM_SEC.ACCESS_TOKEN": credentials.accessToken,
    "WM_QOS.CORRELATION_ID": randomUUID(),
    "WM_SVC.NAME": "Walmart Marketplace",
    "WM_MARKET": env.WALMART_MARKET,
  };
  if (env.WALMART_CONSUMER_CHANNEL_TYPE) headers["WM_CONSUMER.CHANNEL.TYPE"] = env.WALMART_CONSUMER_CHANNEL_TYPE;
  const response = await fetch(`https://marketplace.walmartapis.com/v3/orders?${query}`, {
    headers,
    signal: AbortSignal.timeout(20_000),
  });
  const body = await response.json().catch(() => ({})) as WalmartOrdersResponse & { errors?: Array<{ description?: string; message?: string }> };
  if (!response.ok) {
    throw new AppError(502, body.errors?.[0]?.description || body.errors?.[0]?.message || "Walmart n’a pas pu renvoyer les commandes", "WALMART_ORDER_SYNC_FAILED");
  }
  const orders = body.list?.elements?.order ?? [];
  let synced = 0;
  for (const order of orders.slice(0, MAX_IMPORT)) {
    const normalized = normalizeWalmartOrder(order);
    if (!normalized) continue;
    try {
      await persistNormalizedOrder(tenantId, normalized, "walmart");
      synced += 1;
    } catch (error) {
      if (error instanceof AppError && error.code === "QUOTA_EXCEEDED") return synced;
      throw error;
    }
  }
  return synced;
}

export function normalizeWalmartOrder(order: Record<string, unknown>): NormalizedOrder | null {
  const externalOrderId = String(order.purchaseOrderId ?? "");
  if (!externalOrderId) return null;
  const linesBlock = asRecord(order.orderLines);
  const rawLines = asRecord(linesBlock?.orderLine);
  const lineValues = Array.isArray(linesBlock?.orderLine)
    ? linesBlock.orderLine
    : rawLines
      ? [rawLines]
      : [];
  const lineItems = lineValues.flatMap((value) => {
    const line = asRecord(value);
    if (!line) return [];
    const item = asRecord(line.item) ?? {};
    const quantityBlock = asRecord(line.orderLineQuantity) ?? {};
    const quantity = Number(quantityBlock.amount ?? line.quantity ?? 1);
    const attributes = readCustomization(item);
    const text = findAttribute(attributes, ["text", "custom_text", "personalization"]);
    const font = findAttribute(attributes, ["font", "font_style"]);
    const imageUrl = findAttribute(attributes, ["image_url", "imageurl", "custom_image"]);
    const extraFields = { ...attributes };
    for (const key of ["text", "custom_text", "personalization", "font", "font_style", "image_url", "imageurl", "custom_image"]) delete extraFields[key];
    return [{
      externalProductId: String(item.sku ?? item.productId ?? ""),
      productTitle: String(item.productName ?? item.productTitle ?? "") || undefined,
      quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
      customization: { text, font, imageUrl, extraFields: Object.keys(extraFields).length ? extraFields : undefined },
    }];
  });
  const firstStatus = asRecord(asRecord(lineValues[0])?.orderLineStatuses);
  const statusValue = firstStatus?.orderLineStatus;
  const status = Array.isArray(statusValue)
    ? String(asRecord(statusValue[0])?.status ?? "UNKNOWN")
    : String(asRecord(statusValue)?.status ?? "UNKNOWN");
  const orderDate = Number(order.orderDate);
  return {
    externalOrderId,
    customerEmail: String(order.customerEmailId ?? ""),
    placedAt: Number.isFinite(orderDate) && orderDate > 0 ? new Date(orderDate) : undefined,
    marketplaceStatus: status.toUpperCase(),
    lineItems,
    // Keep production fields only; Walmart order payloads may include shipping address and phone.
    raw: {
      purchaseOrderId: externalOrderId,
      customerOrderId: String(order.customerOrderId ?? ""),
      marketplaceStatus: status,
      lineItems: lineItems.map((line) => ({
        sku: line.externalProductId,
        title: line.productTitle,
        quantity: line.quantity,
        customization: line.customization,
      })),
    },
  };
}

function readCustomization(item: Record<string, unknown>) {
  const values: Record<string, string> = {};
  for (const key of ["customization", "customAttributes", "customOptions", "properties"]) {
    const candidate = item[key];
    if (Array.isArray(candidate)) {
      for (const entry of candidate) {
        const row = asRecord(entry);
        const name = String(row?.name ?? row?.key ?? row?.label ?? "").toLowerCase();
        const value = row?.value;
        if (name && (typeof value === "string" || typeof value === "number")) values[name] = String(value);
      }
    } else {
      const record = asRecord(candidate);
      for (const [name, value] of Object.entries(record ?? {})) {
        if (typeof value === "string" || typeof value === "number") values[name.toLowerCase()] = String(value);
      }
    }
  }
  return values;
}

function findAttribute(values: Record<string, string>, keys: string[]) {
  for (const key of keys) if (values[key]) return values[key];
  return undefined;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
