export const SESSION_COOKIE = "craftly_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export type Role = "admin" | "merchant" | "client";

export type SessionUser = {
  email: string;
  role: Role;
  name: string;
  tenantId?: string;
  studioPaid?: boolean;
  studioPlan?: "starter" | "pro" | "scale";
};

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

export function isValidRole(role: string): role is Role {
  return role === "admin" || role === "merchant" || role === "client";
}

export function canAccessStudio(user: SessionUser | null) {
  if (!user) return false;
  if (user.role === "admin") return true;
  return Boolean(user.studioPaid);
}

export function homeForRole(user: SessionUser | Role) {
  const role = typeof user === "string" ? user : user.role;
  if (role === "admin") return "/admin/dashboard";
  if (role === "merchant") return "/merchant/dashboard";
  return "/client/dashboard";
}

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
  return encodeURIComponent(JSON.stringify(user));
}

export function getSession(raw?: string | null): SessionUser | null {
  const value = raw ?? (typeof document === "undefined" ? null : readBrowserCookie(SESSION_COOKIE));
  if (!value) return null;
  try {
    const decoded = value.startsWith("%") ? decodeURIComponent(value) : value;
    return parseUser(decoded);
  } catch {
    try {
      return parseUser(decodeURIComponent(value));
    } catch {
      return null;
    }
  }
}

function parseUser(decoded: string): SessionUser | null {
  const parsed = JSON.parse(decoded) as SessionUser;
  if (!isValidRole(parsed.role)) return null;
  if (!parsed.email || !parsed.name) return null;
  return parsed;
}

export function logout() {
  if (typeof document === "undefined") return;
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

function readBrowserCookie(name: string) {
  const match = document.cookie.split("; ").find((row) => row.startsWith(`${name}=`));
  return match ? match.slice(name.length + 1) : null;
}
