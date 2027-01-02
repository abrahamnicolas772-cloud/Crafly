"use server";

import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "./constants";
import type { Order, OrderStatus } from "./types";

type Result<T> = { data?: T; error?: string };

export type MerchantDashboardSummary = {
  totalOrders: number;
  ordersThisMonth: number;
  ordersQuota: number | null;
  statusCounts: Record<OrderStatus, number>;
  channels: { shopify: number; tiktok: number; walmart: number; etsy: number };
  latestOrders: Order[];
};

async function request<T>(path: string, init?: RequestInit): Promise<Result<T>> {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return { error: "Connectez-vous avec votre compte marchand API pour consulter les commandes." };
  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...init?.headers,
      },
      cache: "no-store",
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return { error: body?.error?.message || "Impossible de charger les commandes." };
    return { data: body as T };
  } catch {
    return { error: "Impossible de joindre l’API. Vérifiez la configuration de l’API (API_URL)." };
  }
}

export async function listMerchantOrdersAction() {
  const result = await request<{ data: Order[] }>("/v1/orders");
  if (result.error) return { error: result.error };
  return { data: result.data?.data ?? [] };
}

export async function getMerchantDashboardSummaryAction() {
  const result = await request<{ data: MerchantDashboardSummary }>("/v1/orders/summary");
  if (result.error) return { error: result.error };
  return { data: result.data?.data };
}

export async function updateMerchantOrderStatusAction(id: string, status: OrderStatus) {
  return request<{ id: string; status: OrderStatus }>(`/v1/orders/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function reviewMerchantOrderAction(id: string, decision: "approved" | "changes_requested", note: string) {
  return request<{ id: string; status: OrderStatus; production_review: "approved" | "changes_requested"; production_review_note: string | null; production_reviewed_at: string }>(`/v1/orders/${encodeURIComponent(id)}/review`, {
    method: "PATCH", body: JSON.stringify({ decision, note }),
  });
}

export async function replaceOrderProductionFileAction(id: string, customizationId: string, previousId: string, file: import("@/components/studio/production-export").ProductionFile) {
  return request<{ data: boolean }>(`/v1/orders/${encodeURIComponent(id)}/production-file`, {
    method: "PATCH", body: JSON.stringify({ customizationId, previousId, file }),
  });
}

export type ReviewEvent = { decision: "approved" | "changes_requested" | "file_replaced"; note: string | null; created_at: string; reviewer: string | null };
export async function getOrderReviewHistoryAction(id: string) {
  return request<{ data: ReviewEvent[] }>(`/v1/orders/${encodeURIComponent(id)}/review`);
}

export type WorkshopOrder = { id: string; external_order_id: string; platform: string; status: OrderStatus; workshop_operator: string | null; workshop_stage: "printing" | "inspection" | "packing" | "shipped"; shipping_carrier: string | null; shipping_tracking: string | null; shipped_at: string | null; placed_at: string; operator_email: string | null; marketplace_sync_state: "sending" | "synced" | "rejected" | "unknown" | null };
export async function syncShopifyFulfillmentAction(id: string) {
  return request<{ data: { state: string } }>(`/v1/orders/${encodeURIComponent(id)}/marketplace-fulfillment`, { method: "POST" });
}
export async function listTikTokProvidersAction(id: string) {
  return request<{ data: { id: string; name: string }[] }>(`/v1/orders/${encodeURIComponent(id)}/tiktok-providers`);
}
export async function syncTikTokTrackingAction(id: string, providerId: string) {
  return request<{ data: { state: string } }>(`/v1/orders/${encodeURIComponent(id)}/tiktok-tracking`, { method: "POST", body: JSON.stringify({ providerId }) });
}
export async function getWorkshopQueueAction() {
  return request<{ data: WorkshopOrder[]; operators: { id: string; email: string }[] }>("/v1/orders/workshop/queue");
}
export async function updateWorkshopOrderAction(id: string, body: { operator: string | null; stage: WorkshopOrder["workshop_stage"]; carrier: string; tracking: string }) {
  return request<{ data: WorkshopOrder }>(`/v1/orders/${encodeURIComponent(id)}/workshop`, { method: "PATCH", body: JSON.stringify(body) });
}
export async function getWorkshopHistoryAction(id: string) {
  return request<{ data: { details: { stage: WorkshopOrder["workshop_stage"]; operator: string | null; carrier: string; tracking: string }; created_at: string; actor: string | null }[] }>(`/v1/orders/${encodeURIComponent(id)}/workshop-history`);
}
