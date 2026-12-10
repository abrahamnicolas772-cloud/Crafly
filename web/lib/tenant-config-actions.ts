"use server";

import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "./constants";

export type TenantConfigKey = "merchant_settings" | "option_sets";
type Result<T> = { data?: T; error?: string };

async function request<T>(path: string, init?: RequestInit): Promise<Result<T>> {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return { error: "Connectez-vous pour accéder à la configuration de votre boutique." };
  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init?.headers },
      cache: "no-store",
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return { error: body?.error?.message || "Impossible d’enregistrer la configuration." };
    return { data: body as T };
  } catch {
    return { error: "Impossible de joindre l’API. Vérifiez la configuration de l’API (API_URL)." };
  }
}

export async function getTenantConfigAction<T>(key: TenantConfigKey) {
  const result = await request<{ data: { value: T } | null }>(`/v1/tenant-config/${key}`);
  if (result.error) return { error: result.error };
  return { data: result.data?.data?.value ?? null };
}

export async function saveTenantConfigAction(key: TenantConfigKey, value: unknown) {
  return request<{ data: { value: unknown; updated_at: string } }>(`/v1/tenant-config/${key}`, {
    method: "PUT",
    body: JSON.stringify({ value }),
  });
}
