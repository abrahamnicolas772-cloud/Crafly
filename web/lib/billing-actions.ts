"use server";
import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "./constants";
import type { StudioPlanId } from "./studio-plans";

async function billingRequest(path: string, body: object) {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return { error: "Sign in with your merchant account to manage billing." };
  try {
    const response = await fetch(`${API_URL}/v1/billing/${path}`, { method: "POST", cache: "no-store",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) return { error: result.error?.message ?? "Billing unavailable." };
    return { url: typeof result.url === "string" ? result.url : undefined };
  } catch { return { error: "Billing service unavailable." }; }
}
export async function createBillingCheckout(plan: StudioPlanId, annual: boolean) {
  return billingRequest("checkout", { plan, interval: annual ? "annual" : "monthly" });
}
export async function createBillingPortal() { return billingRequest("portal", {}); }
export async function paypalAction(plan: StudioPlanId, annual: boolean, action: "checkout" | "status" | "cancel") {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return { configured: false, error: "Sign in with your merchant account." };
  try {
    const response = await fetch(`${API_URL}/v1/paypal/${action}`, {
      method: action === "status" ? "GET" : "POST", cache: "no-store",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      ...(action === "status" ? {} : { body: JSON.stringify({ plan, interval: annual ? "annual" : "monthly" }) }),
    });
    const body = await response.json();
    return { configured: Boolean(body.configured), url: response.ok ? body.url as string | undefined : undefined,
      error: response.ok ? undefined : body.error?.message as string | undefined };
  } catch { return { configured: false, error: "PayPal is unavailable." }; }
}
export async function getBillingStatus() {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return { configured: false, subscription: null };
  try {
    const response = await fetch(`${API_URL}/v1/billing/status`, {
      headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
    });
    if (!response.ok) return { configured: false, subscription: null };
    return await response.json() as { configured: boolean; subscription: { plan: string; status: string } | null };
  } catch { return { configured: false, subscription: null }; }
}
