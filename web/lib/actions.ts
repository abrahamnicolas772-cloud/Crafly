"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { patchOrderStatus } from "./api";
import { checkoutSchema } from "./checkout-schema";
import { contactSchema } from "./contact-schema";
import { AUTH_HINT_COOKIE, API_URL, ROLE_COOKIE, TOKEN_COOKIE } from "./constants";
import { canAccessStudio, encodeSession, getSession, homeForRole, login, SESSION_COOKIE, SESSION_MAX_AGE, type SessionUser } from "./mock-auth";
import { isStudioPlanId } from "./studio-plans";

export type AuthState = { error: string | null; message?: string | null };
export type ForgotPasswordState = { error: string | null; message: string | null };
export type AdminSetupState = { error: string | null; message: string | null };

function hasStrongPassword(value: string) {
  return value.length >= 12 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
}

export async function setupAdminAction(_prev: AdminSetupState, formData: FormData): Promise<AdminSetupState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  const token = String(formData.get("bootstrapToken") || "");
  if (!hasStrongPassword(password)) return { error: "Use 12+ characters with upper and lowercase letters, a number, and a symbol.", message: null };
  if (password !== confirm) return { error: "The passwords do not match.", message: null };
  if (!token) return { error: "Open the one-time setup link provided for this account.", message: null };
  if (!API_URL) return { error: "The account service is not configured.", message: null };

  try {
    const response = await fetch(`${API_URL}/v1/auth/bootstrap-admin`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-bootstrap-token": token },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return { error: body?.error?.message || "Could not set up the administrator account.", message: null };
  } catch {
    return { error: "Cannot reach the account service. Please try again shortly.", message: null };
  }
  return { error: null, message: "Administrator account ready. You can now sign in." };
}

function clearAuthCookies() {
  for (const name of [SESSION_COOKIE, ROLE_COOKIE, AUTH_HINT_COOKIE, TOKEN_COOKIE]) {
    cookies().set(name, "", { path: "/", maxAge: 0 });
  }
}

export async function loginAction(_prev: AuthState, formData: FormData) {
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const localUser = process.env.NODE_ENV === "production" ? null : login(email, password);
  let user = localUser;
  let token: string | null = null;

  if (localUser?.role === "merchant" || !localUser) {
    try {
      const res = await fetch(`${API_URL}/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        cache: "no-store",
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.token && body.user?.tenantId) {
        token = String(body.token);
        user = {
          email: String(body.user.email || email),
          role: body.user.role === "admin" ? "admin" : "merchant",
          name: String(body.user.name || email.split("@")[0]),
          tenantId: String(body.user.tenantId),
        };
      } else if (!localUser) {
        return { error: body?.error?.message || "Email ou mot de passe incorrect." };
      }
    } catch {
      if (!localUser) return { error: "Impossible de joindre le serveur. Vérifiez la configuration de l’API (API_URL)." };
    }
  }

  if (!user) {
    return { error: "Email ou mot de passe incorrect." };
  }
  cookies().set(TOKEN_COOKIE, token || "", {
    path: "/",
    maxAge: token ? SESSION_MAX_AGE : 0,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
  cookies().set(SESSION_COOKIE, encodeSession(user), {
    path: "/",
    maxAge: SESSION_MAX_AGE,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
  cookies().set(ROLE_COOKIE, user.role, {
    path: "/",
    maxAge: SESSION_MAX_AGE,
    sameSite: "lax",
  });
  cookies().set(AUTH_HINT_COOKIE, "1", {
    path: "/",
    maxAge: SESSION_MAX_AGE,
    sameSite: "lax",
  });
  const from = String(formData.get("from") || "");
  if (from.startsWith("/studio") || from.startsWith("/pricing") || from.startsWith("/pay") || from.startsWith("/checkout")) {
    if (canAccessStudio(user)) redirect("/studio");
    if (from.startsWith("/checkout")) redirect(from);
    redirect("/pricing");
  }
  redirect(homeForRole(user));
}

export async function registerAction(prev: AuthState, formData: FormData) {
  void prev;
  const tenantName = String(formData.get("tenantName") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  if (tenantName.length < 2 || !email.includes("@") || !hasStrongPassword(password)) {
    return { error: "Enter a shop name, a valid email, and a password with 12+ characters, uppercase and lowercase letters, a number, and a symbol." };
  }

  try {
    const res = await fetch(`${API_URL}/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantName, email, password }),
      cache: "no-store",
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.token || !body.user?.tenant_id) {
      return { error: body?.error?.message || "Impossible de créer le compte." };
    }
    const user: SessionUser = {
      email: String(body.user.email || email),
      role: "merchant",
      name: String(body.tenant?.name || tenantName),
      tenantId: String(body.user.tenant_id),
    };
    cookies().set(TOKEN_COOKIE, String(body.token), {
      path: "/",
      maxAge: SESSION_MAX_AGE,
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
    cookies().set(SESSION_COOKIE, encodeSession(user), {
      path: "/",
      maxAge: SESSION_MAX_AGE,
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
    cookies().set(ROLE_COOKIE, user.role, { path: "/", maxAge: SESSION_MAX_AGE, sameSite: "lax" });
    cookies().set(AUTH_HINT_COOKIE, "1", { path: "/", maxAge: SESSION_MAX_AGE, sameSite: "lax" });
  } catch {
    return { error: "Impossible de joindre le serveur. Vérifiez la configuration de l’API (API_URL)." };
  }
  redirect("/merchant/integrations");
}

export async function forgotPasswordAction(_prev: ForgotPasswordState, formData: FormData): Promise<ForgotPasswordState> {
  const email = String(formData.get("email") || "");
  try {
    const res = await fetch(`${API_URL}/v1/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: body?.error?.message || "Impossible de continuer.", message: null };
    }
  } catch {
    return { error: "Cannot reach the API. Check API_URL and API availability.", message: null };
  }
  return { error: null, message: "Si le compte existe, un lien de réinitialisation sera envoyé par e-mail." };
}

export async function resetPasswordAction(_prev: AuthState, formData: FormData) {
  const token = String(formData.get("token") || "");
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  if (!hasStrongPassword(password)) {
    return { error: "Use 12+ characters with uppercase and lowercase letters, a number, and a symbol." };
  }
  if (password !== confirm) {
    return { error: "Les mots de passe ne correspondent pas." };
  }
  try {
    const res = await fetch(`${API_URL}/v1/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: body?.error?.message || "Impossible de mettre à jour le mot de passe." };
    }
  } catch {
    return { error: "Cannot reach the API. Check API_URL and API availability." };
  }
  redirect("/login");
}

export async function logoutAction() {
  clearAuthCookies();
  redirect("/");
}

export type PayState = { error: string | null };

export async function payStudioAction(_prev: PayState, formData: FormData) {
  const isProduction = process.env.NODE_ENV === "production";
  const session = getSession(cookies().get(SESSION_COOKIE)?.value);
  const planHint = String(formData.get("plan") || "");
  const checkoutFrom = isStudioPlanId(planHint) ? `/checkout?plan=${planHint}` : "/pricing";
  if (!session) redirect(`/login?from=${encodeURIComponent(checkoutFrom)}`);
  if (isProduction) {
    return { error: "Le paiement en ligne n’est pas encore activé. Aucun forfait n’a été facturé." };
  }
  const parsed = checkoutSchema.safeParse({
    plan: formData.get("plan"),
    cardName: formData.get("cardName"),
    cardNumber: formData.get("cardNumber"),
    expiry: formData.get("expiry"),
    cvc: formData.get("cvc"),
  });
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message;
    return { error: first || "Vérifiez les informations de paiement." };
  }
  const next: SessionUser = { ...session, studioPaid: true, studioPlan: parsed.data.plan };
  cookies().set(SESSION_COOKIE, encodeSession(next), {
    path: "/",
    maxAge: SESSION_MAX_AGE,
    sameSite: "lax",
    httpOnly: true,
    secure: isProduction,
  });
  redirect("/studio");
}

export async function uploadAvatarAction(_prev: AuthState, formData: FormData): Promise<AuthState & { url?: string }> {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choisissez une image." };
  }
  const payload = new FormData();
  payload.set("file", file);
  try {
    const res = await fetch(`${API_URL}/v1/auth/avatar`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: payload,
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: body?.error?.message || "Impossible d’enregistrer la photo." };
    }
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    return { error: null, url: body.avatar_url as string };
  } catch {
    return { error: "Cannot reach the API. Check API_URL and API availability." };
  }
}

export async function removeAvatarAction(): Promise<AuthState> {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  try {
    const res = await fetch(`${API_URL}/v1/auth/avatar`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return { error: body?.error?.message || "Impossible de retirer la photo." };
    }
  } catch {
    return { error: "Cannot reach the API. Check API_URL and API availability." };
  }
  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { error: null };
}

export type ContactState = { error: string | null; ok: boolean };

export async function contactAction(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const parsed = contactSchema.safeParse({
    shop: formData.get("shop"),
    email: formData.get("email"),
    channel: formData.get("channel"),
    message: formData.get("message"),
  });
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message;
    return { error: first || "Vérifiez le formulaire.", ok: false };
  }
  return { error: null, ok: true };
}

export async function markProcessedAction(orderId: string) {
  await patchOrderStatus(orderId, "fulfilled");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/dashboard");
}
