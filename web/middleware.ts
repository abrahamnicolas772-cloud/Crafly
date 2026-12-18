import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { canAccessStudio, homeForRole, SESSION_COOKIE } from "./lib/session-model";
import { getEdgeSession } from "./lib/session-edge";
import { API_URL, TOKEN_COOKIE } from "./lib/constants";

async function hasActivePlan(request: NextRequest) {
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  if (!token || !API_URL) return false;
  try {
    const response = await fetch(`${API_URL}/v1/billing/access`, {
      headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    return response.ok && (await response.json()).allowed === true;
  } catch { return false; }
}

const AUTH_PREFIXES = ["/login", "/signup", "/forgot", "/reset"];

function isAuthPath(pathname: string) {
  return AUTH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function isLegacyDashboard(pathname: string) {
  return pathname === "/dashboard" || pathname === "/app" || pathname === "/app/dashboard" || pathname.startsWith("/app/");
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await getEdgeSession(request.cookies.get(SESSION_COOKIE)?.value);

  if (isAuthPath(pathname)) {
    return NextResponse.next();
  }

  if (isLegacyDashboard(pathname)) {
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.redirect(new URL(homeForRole(session), request.url));
  }

  if (pathname === "/pay" || pathname.startsWith("/pay/")) {
    return NextResponse.redirect(new URL("/pricing", request.url));
  }

  if (pathname === "/pricing" || pathname.startsWith("/pricing/")) {
    if (session && canAccessStudio(session) && session.role !== "merchant") {
      return NextResponse.redirect(new URL("/studio", request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/checkout" || pathname.startsWith("/checkout/")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      const from = `${pathname}${request.nextUrl.search}`;
      loginUrl.searchParams.set("from", from);
      return NextResponse.redirect(loginUrl);
    }
    if (canAccessStudio(session) && session.role !== "merchant") {
      return NextResponse.redirect(new URL("/studio", request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/studio" || pathname.startsWith("/studio/")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("from", "/studio");
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.role !== "admin") {
      return NextResponse.redirect(new URL(homeForRole(session), request.url));
    }
  }

  if (pathname.startsWith("/merchant")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.role !== "merchant") {
      return NextResponse.redirect(new URL(homeForRole(session), request.url));
    }
    if ((pathname === "/merchant/integrations" || pathname.startsWith("/merchant/integrations/")) && !(await hasActivePlan(request))) {
      return NextResponse.redirect(new URL("/pricing", request.url));
    }
  }

  if (pathname.startsWith("/client")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.role !== "client") {
      return NextResponse.redirect(new URL(homeForRole(session), request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/login/:path*",
    "/signup",
    "/signup/:path*",
    "/forgot",
    "/forgot/:path*",
    "/reset",
    "/reset/:path*",
    "/dashboard",
    "/app",
    "/app/:path*",
    "/admin/:path*",
    "/merchant/:path*",
    "/client/:path*",
    "/studio",
    "/studio/:path*",
    "/pay",
    "/pay/:path*",
    "/pricing",
    "/pricing/:path*",
    "/checkout",
    "/checkout/:path*",
  ],
};
