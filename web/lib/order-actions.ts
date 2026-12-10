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
  channels: { shopify: number; tiktok: number; walmart: number };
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
