"use server";

import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "./constants";

export type ApiKeyRecord = {
  id: string;
  name: string;
  prefix: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
};
type Result<T> = { data?: T; error?: string };

async function request<T>(path: string, init?: RequestInit): Promise<Result<T>> {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return { error: "Connectez-vous pour gérer les clés API de votre boutique." };
  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init?.headers },
      cache: "no-store",
    });
    if (response.status === 204) return { data: undefined as T };
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return { error: body?.error?.message || "La gestion de la clé API a échoué." };
    return { data: body as T };
  } catch {
    return { error: "Impossible de joindre l’API. Vérifiez la configuration de l’API (API_URL)." };
  }
}

export async function listApiKeysAction() {
  const result = await request<{ data: ApiKeyRecord[] }>("/v1/api-keys");
  if (result.error) return { error: result.error };
  return { data: result.data?.data ?? [] };
}

export async function createApiKeyAction(name = "Widget") {
  return request<ApiKeyRecord & { key: string }>("/v1/api-keys", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export async function revokeApiKeyAction(id: string) {
  return request<void>(`/v1/api-keys/${encodeURIComponent(id)}`, { method: "DELETE" });
}
