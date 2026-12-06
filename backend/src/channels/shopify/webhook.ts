import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../../env.js";
import type { NormalizedOrder } from "../types.js";

export function verifyHmac(headers: Record<string, string | undefined>, rawBody: Buffer) {
  const header = headers["x-shopify-hmac-sha256"] ?? headers["X-Shopify-Hmac-Sha256"];
  if (!header || !env.SHOPIFY_API_SECRET) return false;
  const digest = createHmac("sha256", env.SHOPIFY_API_SECRET).update(rawBody).digest("base64");
  const a = Buffer.from(digest);
  const b = Buffer.from(header);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function propertiesMap(properties: unknown): Record<string, string> {
  if (Array.isArray(properties)) {
    const out: Record<string, string> = {};
    for (const item of properties) {
      const row = asRecord(item);
      if (!row) continue;
      const name = String(row.name ?? "");
      if (!name) continue;
      out[name] = String(row.value ?? "");
    }
    return out;
  }
  const rec = asRecord(properties);
  if (!rec) return {};
  return Object.fromEntries(Object.entries(rec).map(([key, value]) => [key, String(value ?? "")]));
}

export function parseOrder(payload: unknown): NormalizedOrder | null {
  const root = asRecord(payload);
  if (!root) return null;
  const externalOrderId = root.id != null ? String(root.id) : "";
  if (!externalOrderId) return null;
  const customerEmail = String(root.email ?? root.contact_email ?? "");
  const lineItemsRaw = Array.isArray(root.line_items) ? root.line_items : [];
  const lineItems = lineItemsRaw.map((item) => {
    const row = asRecord(item) ?? {};
    const props = propertiesMap(row.properties);
    const extraFields: Record<string, string> = {};
    for (const [key, value] of Object.entries(props)) {
      const lower = key.toLowerCase();
      if (lower === "text" || lower === "font" || lower === "imageurl" || lower === "image_url") continue;
      extraFields[key] = value;
    }
    return {
      externalProductId: String(row.product_id ?? row.sku ?? ""),
      productTitle: String(row.title ?? "") || undefined,
      quantity: typeof row.quantity === "number" ? row.quantity : Number(row.quantity ?? 1) || 1,
      customization: {
        text: props.text ?? props.Text ?? props.custom_text,
        font: props.font ?? props.Font,
        imageUrl: props.imageUrl ?? props.image_url ?? props._imageUrl,
        extraFields: Object.keys(extraFields).length ? extraFields : undefined,
      },
    };
  });

  return {
    externalOrderId,
    customerEmail,
    marketplaceStatus: root.cancelled_at ? "CANCELLED" : String(root.financial_status ?? "").toUpperCase() || undefined,
    placedAt: typeof root.created_at === "string" && !Number.isNaN(Date.parse(root.created_at)) ? new Date(root.created_at) : undefined,
    lineItems,
    raw: payload,
  };
}
