"use server";

import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "./constants";
import type { StudioCartLine } from "./studio-cart";

type Result<T> = { data?: T; error?: string };

function getToken() {
  return cookies().get(TOKEN_COOKIE)?.value;
}

export async function getStudioCartAction(): Promise<Result<StudioCartLine[] | null>> {
  const token = getToken();
  if (!token) return { error: "Connectez-vous pour charger le panier du compte." };
  try {
    const response = await fetch(`${API_URL}/v1/studio/cart`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return { error: body?.error?.message || "Impossible de charger le panier." };
    return { data: body.data ?? null };
  } catch {
    return { error: "Impossible de joindre le serveur." };
  }
}

export async function saveStudioCartAction(lines: StudioCartLine[]): Promise<Result<boolean>> {
  const token = getToken();
  if (!token) return { error: "Connectez-vous pour synchroniser le panier." };
  try {
    const response = await fetch(`${API_URL}/v1/studio/cart`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ lines }),
      cache: "no-store",
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return { error: body?.error?.message || "Impossible d’enregistrer le panier." };
    return { data: true };
  } catch {
    return { error: "Impossible de joindre le serveur." };
  }
}
