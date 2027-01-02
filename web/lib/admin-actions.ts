"use server";

import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "./constants";
import type { AdminSettingsData } from "./settings-schema";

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
  revenue: { totalUsdCents: number; monthUsdCents: number; paymentCount: number };
  recentPayments: Array<{
    id: string;
    payment_type: "subscription" | "single_export";
    amount_total: number;
    currency: string;
    paid_at: string;
    merchant_name: string;
  }>;
};

export type AdminTenantDetailData = AdminTenantRow & {
  users: Array<{ email: string; role: string; created_at: string }>;
  channels: Array<{ channel: string; status: string; connected_at: string | null; last_synced_at: string | null }>;
};

export type PlatformStatus = { maintenanceMode: boolean; supportEmail: string };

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

export async function updateAdminTenantPlanAction(id: string, plan: "starter" | "pro" | "scale") {
  return request<{ data: { id: string; plan: typeof plan; monthly_order_quota: number | null } }>(
    `/v1/admin/tenants/${encodeURIComponent(id)}/plan`, { method: "PATCH", body: JSON.stringify({ plan }) });
}

export async function getAdminSettingsAction() {
  const result = await request<{ data: AdminSettingsData }>("/v1/admin/settings");
  if (result.error) return { error: result.error };
  return { data: result.data?.data };
}

export async function saveAdminSettingsAction(settings: AdminSettingsData) {
  const result = await request<{ data: AdminSettingsData }>("/v1/admin/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
  if (result.error) return { error: result.error };
  return { data: result.data?.data };
}

export async function getPlatformStatusAction() {
  try {
    const response = await fetch(`${API_URL}/v1/platform/status`, { cache: "no-store" });
    if (!response.ok) return { data: { maintenanceMode: false, supportEmail: "support@customifypro.com" } };
    const body = await response.json() as { data: PlatformStatus };
    return { data: body.data };
  } catch {
    return { data: { maintenanceMode: false, supportEmail: "support@customifypro.com" } };
  }
}
