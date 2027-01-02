"use server";

import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "./constants";

type ChannelStatus = { id: "shopify" | "tiktok" | "walmart" | "etsy"; configured?: boolean; status: string; connectedAt: string | null; lastSyncedAt: string | null; shop: string | null };
type ActionResult<T> = { data?: T; error?: string };

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<ActionResult<T>> {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return { error: "Connectez-vous avec un compte marchand pour gérer les intégrations." };
  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...init.headers,
      },
      cache: "no-store",
    });
    if (response.status === 204) return { data: undefined as T };
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return { error: body?.error?.message || "La demande n’a pas abouti." };
    return { data: body as T };
  } catch {
    return { error: "Impossible de joindre l’API. Vérifiez la configuration de l’API (API_URL)." };
  }
}

export async function getChannelConnectionsAction() {
  return apiRequest<{ plan: "starter" | "pro" | "scale"; data: ChannelStatus[] }>("/v1/channels");
}

export async function startShopifyConnectionAction(shopInput: string) {
  const shop = shopInput.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(shop)) {
    return { error: "Saisissez le domaine de votre boutique, par exemple ma-boutique.myshopify.com." };
  }
  return apiRequest<{ url: string }>("/v1/channels/shopify/connect", {
    method: "POST",
    body: JSON.stringify({ shop }),
  });
}

export async function startTikTokShopConnectionAction() {
  return apiRequest<{ url: string }>("/v1/channels/tiktok/connect", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function startWalmartConnectionAction() {
  return apiRequest<{ url: string }>("/v1/channels/walmart/connect", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function startEtsyConnectionAction() {
  return apiRequest<{ url: string }>("/v1/channels/etsy/connect", { method: "POST", body: JSON.stringify({}) });
}

export async function disconnectChannelAction(channel: ChannelStatus["id"]) {
  return apiRequest<void>(`/v1/channels/${channel}`, { method: "DELETE" });
}

export async function syncChannelOrdersAction(channel: "shopify" | "tiktok" | "walmart" | "etsy") {
  return apiRequest<{ data: { channel: "shopify" | "tiktok" | "walmart" | "etsy"; syncedOrders: number; lastSyncedAt: string; warnings?: string[] } }>(`/v1/channels/${channel}/sync`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function previewTikTokProductsAction() {
  return apiRequest<{ data: Array<{ id: string; title: string; status: string }>; preview: boolean }>("/v1/channels/tiktok/products");
}
