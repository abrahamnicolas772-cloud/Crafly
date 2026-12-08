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
