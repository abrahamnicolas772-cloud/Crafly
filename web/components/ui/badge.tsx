"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { cn } from "@/lib/cn";
import type { OrderStatus } from "@/lib/types";
import { HTMLAttributes } from "react";

const statusStyles: Record<OrderStatus, string> = {
  received: "border-amber-400/30 bg-amber-400/10 text-amber-100",
  customizing: "border-sky-400/30 bg-sky-400/10 text-sky-100",
  ready: "border-violet-400/30 bg-violet-400/10 text-violet-100",
  sent_to_workshop: "border-indigo-400/30 bg-indigo-400/10 text-indigo-100",
  fulfilled: "border-emerald-400/30 bg-emerald-400/10 text-emerald-100",
  error: "border-red-500/40 bg-red-500/15 text-red-200",
};

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-xs font-medium",
        className,
      )}
      {...props}
    />
  );
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const t = useAppCopy();
  return (
    <Badge className={cn("capitalize", statusStyles[status])}>{t.orderStatus[status]}</Badge>
  );
}
