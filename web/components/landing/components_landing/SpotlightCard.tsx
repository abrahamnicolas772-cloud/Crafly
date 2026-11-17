"use client";

import { cn } from "@/lib/cn";
import { MouseEvent, ReactNode, useCallback, useState } from "react";

export function SpotlightCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const [pos, setPos] = useState({ x: 50, y: 50 });

  const onMove = useCallback((e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  }, []);

  return (
    <div
      onMouseMove={onMove}
      style={{ ["--mouse-x" as string]: `${pos.x}%`, ["--mouse-y" as string]: `${pos.y}%` }}
      className={cn(
        "group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.03] p-8 backdrop-blur-2xl",
        "before:pointer-events-none before:absolute before:inset-0 before:rounded-3xl before:bg-gradient-to-br before:from-white/[0.08] before:to-transparent",
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-3xl after:opacity-0 after:transition-opacity after:duration-300 hover:after:opacity-100",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(420px circle at var(--mouse-x) var(--mouse-y), rgba(251,113,133,0.16), transparent 42%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(320px circle at var(--mouse-x) var(--mouse-y), rgba(225,29,72,0.18), transparent 46%)",
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
