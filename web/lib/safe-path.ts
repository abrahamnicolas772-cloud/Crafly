import { homeForRole, type Role } from "./mock-auth";

export function safeNextPath(value: string | null | undefined, role?: Role): string {
  const fallback = role ? homeForRole(role) : "/merchant/dashboard";
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (value.startsWith("/login") || value.startsWith("/signup") || value.startsWith("/forgot") || value.startsWith("/reset")) {
    return fallback;
  }
  if (role === "admin" && value.startsWith("/merchant")) return homeForRole("admin");
  if (role === "merchant" && value.startsWith("/admin")) return homeForRole("merchant");
  return value;
}
