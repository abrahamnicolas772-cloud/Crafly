import { AppError } from "../../errors.js";
import { env } from "../../env.js";
import { persistNormalizedOrder } from "./ingest.js";
import { parseOrder } from "./webhook.js";

const ORDERS_PER_PAGE = 10;
const MAX_ORDERS = 50;

type ShopifyOrderPage = {
  data?: {
    orders?: {
      edges?: Array<{
        cursor: string;
        node: {
          legacyResourceId: string;
          createdAt: string;
          cancelledAt?: string | null;
          displayFinancialStatus?: string | null;
          lineItems?: {
            nodes?: Array<{
              product?: { legacyResourceId?: string } | null;
              sku?: string | null;
              title: string;
              quantity: number;
              customAttributes?: Array<{ key: string; value: string }>;
            }>;
          };
        };
      }>;
      pageInfo?: { hasNextPage: boolean; endCursor?: string | null };
    };
  };
  errors?: Array<{ message?: string }>;
};

export async function syncRecentShopifyOrders(shop: string, accessToken: string, tenantId: string) {
  let cursor: string | null = null;
  let imported = 0;

  while (imported < MAX_ORDERS) {
    const page = await fetchOrderPage(shop, accessToken, cursor);
    const edges = page.data?.orders?.edges ?? [];
    for (const edge of edges) {
      const normalized = parseOrder({
        id: edge.node.legacyResourceId,
        created_at: edge.node.createdAt,
        cancelled_at: edge.node.cancelledAt,
        financial_status: edge.node.displayFinancialStatus,
        line_items: (edge.node.lineItems?.nodes ?? []).map((item) => ({
          product_id: item.product?.legacyResourceId,
          sku: item.sku,
          title: item.title,
          quantity: item.quantity,
          properties: (item.customAttributes ?? []).map((attribute) => ({ name: attribute.key, value: attribute.value })),
        })),
      });
      if (!normalized) continue;
      try {
        await persistNormalizedOrder(tenantId, normalized);
        imported += 1;
      } catch (error) {
        if (error instanceof AppError && error.code === "QUOTA_EXCEEDED") return imported;
        throw error;
      }
      if (imported >= MAX_ORDERS) break;
    }

    const pageInfo = page.data?.orders?.pageInfo;
    if (!pageInfo?.hasNextPage || !pageInfo.endCursor) break;
    cursor = pageInfo.endCursor;
  }
  return imported;
}

async function fetchOrderPage(shop: string, accessToken: string, after: string | null) {
  const response = await fetch(`https://${shop}/admin/api/${env.SHOPIFY_API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": accessToken },
    body: JSON.stringify({
      query: `query RecentOrders($after: String) {
        orders(first: ${ORDERS_PER_PAGE}, after: $after, sortKey: UPDATED_AT, reverse: true) {
          edges {
            cursor
            node {
              legacyResourceId
              createdAt
              cancelledAt
              displayFinancialStatus
              lineItems(first: 50) {
                nodes {
                  product { legacyResourceId }
                  sku
                  title
                  quantity
                  customAttributes { key value }
                }
              }
            }
          }
          pageInfo { hasNextPage endCursor }
        }
      }`,
      variables: { after },
    }),
  });
  if (!response.ok) {
    throw new AppError(502, "Shopify n’a pas pu renvoyer les commandes récentes", "SHOPIFY_ORDER_SYNC_FAILED");
  }
  const result = (await response.json()) as ShopifyOrderPage;
  if (result.errors?.length || !result.data?.orders) {
    throw new AppError(502, result.errors?.[0]?.message || "Réponse Shopify invalide pendant la synchronisation", "SHOPIFY_ORDER_SYNC_FAILED");
  }
  return result;
}
