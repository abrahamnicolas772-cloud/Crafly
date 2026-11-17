import { cn } from "@/lib/cn";
import { HTMLAttributes } from "react";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/[0.10] bg-white/[0.045] p-5 text-white backdrop-blur-xl",
        className,
      )}
      {...props}
    />
  );
}
