import { cn } from "@/lib/cn";
import { InputHTMLAttributes, forwardRef } from "react";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-11 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white outline-none placeholder:text-rose-100/35 focus:border-red-500/50 focus:ring-4 focus:ring-red-500/15",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";
