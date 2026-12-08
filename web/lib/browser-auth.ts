import { AUTH_HINT_COOKIE, ROLE_COOKIE } from "./constants";
import type { Role } from "./session-model";

export function getBrowserRole(): Role | null {
  if (typeof document === "undefined") return null;
  const cookies = document.cookie.split("; ");
  const hasAuthHint = cookies.some((row) => row.startsWith(`${AUTH_HINT_COOKIE}=`));
  const roleValue = cookies.find((row) => row.startsWith(`${ROLE_COOKIE}=`))?.slice(ROLE_COOKIE.length + 1);
  if (!hasAuthHint || !roleValue) return null;
  const role = decodeURIComponent(roleValue);
  return role === "admin" || role === "merchant" || role === "client" ? role : null;
}
