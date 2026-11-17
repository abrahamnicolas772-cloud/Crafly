import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSession, homeForRole, SESSION_COOKIE, type Role } from "./mock-auth";

export function requireSession(role: Role) {
  const session = getSession(cookies().get(SESSION_COOKIE)?.value);
  if (!session) redirect("/login");
  if (session.role !== role) redirect(homeForRole(session));
  return session;
}
