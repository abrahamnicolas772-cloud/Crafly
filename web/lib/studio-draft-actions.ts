"use server";

import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "./constants";

type Result<T> = { data?: T; error?: string };

function getToken() {
  return cookies().get(TOKEN_COOKIE)?.value;
}

export async function getStudioDraftAction(): Promise<Result<unknown | null>> {
  const token = getToken();
  if (!token) return { error: "Connectez-vous pour charger le brouillon enregistré." };
  try {
    const response = await fetch(`${API_URL}/v1/studio/drafts`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return { error: body?.error?.message || "Impossible de charger le brouillon." };
    return { data: body.data ?? null };
  } catch {
    return { error: "Impossible de joindre le serveur." };
  }
}

export async function saveStudioDraftAction(optionSetId: string, value: Record<string, unknown>): Promise<Result<boolean>> {
  const token = getToken();
  if (!token) return { error: "Connectez-vous pour enregistrer le brouillon sur le serveur." };
  try {
    const response = await fetch(`${API_URL}/v1/studio/drafts`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ optionSetId, value }),
      cache: "no-store",
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return { error: body?.error?.message || "Impossible d’enregistrer le brouillon." };
    return { data: true };
  } catch {
    return { error: "Impossible de joindre le serveur." };
  }
}
