import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { API_URL, TOKEN_COOKIE } from "./constants";
import type { MerchantUser, Order, OrderStatus } from "./types";

export { API_URL, TOKEN_COOKIE };

export function getToken() {
  return cookies().get(TOKEN_COOKIE)?.value;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  if (res.status === 401) {
    redirect("/login");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.error?.message || `Request failed (${res.status})`);
  }
  return body as T;
}

export function getMe() {
  return request<MerchantUser>("/v1/auth/me");
}

export async function getOrders() {
  const body = await request<{ data: Order[] }>("/v1/orders");
  return body.data ?? [];
}

export function getOrder(id: string) {
  return request<Order>(`/v1/orders/${id}`);
}

export function patchOrderStatus(id: string, status: OrderStatus) {
  return request<Order>(`/v1/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}
