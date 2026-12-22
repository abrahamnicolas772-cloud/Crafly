"use server";
import { cookies } from "next/headers";
import { API_URL, TOKEN_COOKIE } from "./constants";

export async function getStudioSummaryAccess() {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return { allowed: false, preview: false, trial: false, verified: false };
  try {
    const response = await fetch(`${API_URL}/v1/billing/access`, {
      headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
    });
    if (!response.ok) return { allowed: false, preview: false, trial: false, verified: false };
    const access = await response.json();
    return { allowed: access.allowed === true, preview: access.allowed === true || access.credit === true || access.trial === true, trial: access.trial === true, verified: true };
  } catch { return { allowed: false, preview: false, trial: false, verified: false }; }
}

export async function getStudioAccess() {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return false;
  try {
    const response = await fetch(`${API_URL}/v1/billing/access`, {
      headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
    });
    return response.ok && (await response.json()).allowed === true;
  } catch { return false; }
}

export async function getPreviewAccess() {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return false;
  try {
    const response = await fetch(`${API_URL}/v1/billing/access`, {
      headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
    });
    if (!response.ok) return false;
    const access = await response.json();
    return access.allowed === true || access.credit === true;
  } catch { return false; }
}

export async function exportPayment(action: "checkout" | "redeem" | "consume", sessionId?: string) {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return { error: "Sign in required." };
  try {
    const response = await fetch(`${API_URL}/v1/billing/export-${action}`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }), cache: "no-store",
    });
    const body = await response.json();
    if (!response.ok) return { error: body.error?.message ?? "Payment unavailable." };
    return { url: body.url as string | undefined, ok: body.ok === true };
  } catch { return { error: "Payment unavailable." }; }
}

export async function paypalExport(action: "checkout" | "capture", orderId?: string) {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return { error: "Sign in required." };
  try {
    const response = await fetch(`${API_URL}/v1/paypal/export-${action}`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }), cache: "no-store",
    });
    const body = await response.json();
    return response.ok ? { url: body.url as string | undefined, ok: body.ok === true } :
      { error: body.error?.message ?? "PayPal unavailable." };
  } catch { return { error: "PayPal unavailable." }; }
}
