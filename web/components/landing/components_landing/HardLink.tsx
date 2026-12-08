"use client";

import { getBrowserRole } from "@/lib/browser-auth";
import type { ReactNode } from "react";
import { useSignedIn } from "./auth-hint";

export const LOGIN_HREF = "/login";
export const APP_HREF = "/merchant/dashboard";
export const ADMIN_HREF = "/admin/dashboard";

const AUTH_HREFS = new Set(["/login", "/signup", "/forgot", "/reset"]);

function sessionHome() {
  const role = getBrowserRole();
  if (role === "admin") return ADMIN_HREF;
  if (role === "merchant") return APP_HREF;
  if (role === "client") return "/client/dashboard";
  return LOGIN_HREF;
}

function appHref(href: string) {
  if (AUTH_HREFS.has(href)) return href;
  if (href === "/dashboard" || href === "/app/dashboard" || href === "/app") {
    return sessionHome();
  }
  return href;
}

export function goLogin() {
  window.location.assign(LOGIN_HREF);
}

export function HardLink({
  href = LOGIN_HREF,
  className,
  children,
}: {
  href?: string;
  className?: string;
  children: ReactNode;
}) {
  useSignedIn();
  const target = appHref(href);
  return (
    <a
      href={target}
      className={className}
      onClick={(event) => {
        event.preventDefault();
        window.location.assign(target);
      }}
    >
      {children}
    </a>
  );
}
