"use server";

import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "./constants";

export type MerchantAccountSummary = {
  id: string;
  email: string;
  role: string;
  tenant_id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  monthly_order_quota: number | null;
};

export async function getMerchantAccountSummaryAction() {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return { error: "Connectez-vous pour accéder au compte de votre boutique." };
  try {
    const response = await fetch(`${API_URL}/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body) return { error: "Impossible de charger le compte de la boutique." };
    return { data: body as MerchantAccountSummary };
  } catch {
    return { error: "Impossible de joindre l’API. Vérifiez la configuration de l’API (API_URL)." };
  }
}
