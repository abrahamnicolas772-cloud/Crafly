"use server";

import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "./constants";

export type AdminTenantStatus = "active" | "suspended";

export type AdminTenantRow = {
  id: string;
  name: string;
  slug: string;
  plan: "starter" | "pro" | "scale";
  status: AdminTenantStatus;
  monthly_order_quota: number | null;
  created_at: string;
  owner_email: string | null;
  orders_processed: number;
  connected_channels: number;
};

export type AdminOverview = {
  tenants: { total: number; active: number; suspended: number };
  orders: { total: number; this_month: number };
  connectedChannels: number;
  plans: Array<{ plan: string; count: number }>;
  monthlyOrders: Array<{ month: string; orders: number }>;
};

export type AdminTenantDetailData = AdminTenantRow & {
  users: Array<{ email: string; role: string; created_at: string }>;
  channels: Array<{ channel: string; status: string; connected_at: string | null; last_synced_at: string | null }>;
};

type ActionResult<T> = { data?: T; error?: string };

async function request<T>(path: string, init: RequestInit = {}): Promise<ActionResult<T>> {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return { error: "Connectez-vous avec un compte administrateur." };
  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init.headers },
      cache: "no-store",
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return { error: body?.error?.message || "Impossible de charger les données administrateur." };
    return { data: body as T };
  } catch {
    return { error: "Impossible de joindre l’API." };
  }
}

export async function getAdminOverviewAction() {
  const result = await request<{ data: AdminOverview }>("/v1/admin/overview");
  if (result.error) return { error: result.error };
  return { data: result.data?.data };
}

export async function listAdminTenantsAction() {
  const result = await request<{ data: AdminTenantRow[] }>("/v1/admin/tenants");
  if (result.error) return { error: result.error };
  return { data: result.data?.data ?? [] };
}

export async function getAdminTenantAction(id: string) {
  const result = await request<{ data: AdminTenantDetailData }>(`/v1/admin/tenants/${encodeURIComponent(id)}`);
  if (result.error) return { error: result.error };
  return { data: result.data?.data };
}

export async function updateAdminTenantStatusAction(id: string, status: AdminTenantStatus) {
  const result = await request<{ data: { id: string; status: AdminTenantStatus } }>(
    `/v1/admin/tenants/${encodeURIComponent(id)}/status`,
    { method: "PATCH", body: JSON.stringify({ status }) },
  );
  if (result.error) return { error: result.error };
  return { data: result.data?.data };
}
