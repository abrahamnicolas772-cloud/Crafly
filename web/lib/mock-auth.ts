import { createHmac, timingSafeEqual } from "node:crypto";
import { isValidRole, SESSION_COOKIE } from "./session-model";
import type { SessionUser } from "./session-model";
export * from "./session-model";

const ACCOUNTS: Array<SessionUser & { password: string }> = [
  { email: "admin1@hub.local", password: "Admin123!", role: "admin", name: "Admin 1" },
  { email: "admin2@hub.local", password: "Admin123!", role: "admin", name: "Admin 2" },
  {
    email: "client@test.local",
    password: "Client123!",
    role: "merchant",
    name: "Boutique Test",
    tenantId: "tenant-demo",
  },
  {
    email: "acheteur@test.local",
    password: "Acheteur123!",
    role: "client",
    name: "Léa Martin",
  },
];

export function login(email: string, password: string): SessionUser | null {
  const normalized = email.trim().toLowerCase();
  const account = ACCOUNTS.find((item) => item.email.toLowerCase() === normalized && item.password === password);
  if (!account) return null;
  return {
    email: account.email,
    role: account.role,
    name: account.name,
    tenantId: account.tenantId,
    studioPaid: false,
  };
}

export function encodeSession(user: SessionUser) {
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({ ...user, iat: now, exp: now + 60 * 60 * 24 * 7 })).toString("base64url");
  const signature = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function getSession(raw?: string | null): SessionUser | null {
  if (!raw) return null;
  try {
    const [payload, suppliedSignature, extra] = raw.split(".");
    if (!payload || !suppliedSignature || extra) return null;
    const expectedSignature = createHmac("sha256", sessionSecret()).update(payload).digest();
    const supplied = Buffer.from(suppliedSignature, "base64url");
    if (supplied.length !== expectedSignature.length || !timingSafeEqual(supplied, expectedSignature)) return null;
    return parseUser(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function parseUser(decoded: string): SessionUser | null {
  const parsed = JSON.parse(decoded) as SessionUser & { iat?: number; exp?: number };
  if (!isValidRole(parsed.role)) return null;
  if (!parsed.email || !parsed.name) return null;
  const now = Math.floor(Date.now() / 1000);
  if (!parsed.iat || !parsed.exp || parsed.iat > now + 60 || parsed.exp <= now) return null;
  const session = { ...parsed };
  delete session.iat;
  delete session.exp;
  return session;
}

export function logout() {
  if (typeof document === "undefined") return;
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

function sessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV !== "production") return "crafly-local-development-session-secret";
  throw new Error("SESSION_SECRET must be configured in production");
}
