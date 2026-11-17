"use client";

import { cn } from "@/lib/cn";
import { X } from "lucide-react";
import { createContext, useContext, type HTMLAttributes, type ReactNode } from "react";

type DialogContextValue = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const DialogContext = createContext<DialogContextValue | null>(null);

export function Dialog({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  return <DialogContext.Provider value={{ open, onOpenChange }}>{children}</DialogContext.Provider>;
}

export function DialogContent({ className, children, title }: HTMLAttributes<HTMLDivElement> & { title: string }) {
  const ctx = useContext(DialogContext);
  if (!ctx?.open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/70" aria-label="Fermer" onClick={() => ctx.onOpenChange(false)} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative z-10 w-full max-w-lg rounded-2xl border border-white/10 bg-[#140308]/95 p-6 text-white shadow-[0_40px_120px_rgba(0,0,0,0.55)] backdrop-blur-2xl",
          className,
        )}
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          <button type="button" className="rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white" onClick={() => ctx.onOpenChange(false)}>
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
