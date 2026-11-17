import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSession, homeForRole, SESSION_COOKIE } from "@/lib/mock-auth";

export default function LegacyAppDashboardPage() {
  const session = getSession(cookies().get(SESSION_COOKIE)?.value);
  if (!session) redirect("/login");
  redirect(homeForRole(session));
}
