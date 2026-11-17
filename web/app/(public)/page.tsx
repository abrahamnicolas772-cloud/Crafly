import { LandingView } from "@/components/landing/LandingView";
import { getSession, homeForRole, SESSION_COOKIE } from "@/lib/mock-auth";
import { cookies } from "next/headers";

export default function Page() {
  const session = getSession(cookies().get(SESSION_COOKIE)?.value);
  return (
    <LandingView
      signedIn={Boolean(session)}
      homeHref={session ? homeForRole(session) : "/login"}
      user={session}
    />
  );
}
