"use client";

import { motion, type HTMLMotionProps } from "framer-motion";

export function FadeIn({
  children,
  delay = 0,
  className,
  immediate = false,
  ...props
}: HTMLMotionProps<"div"> & { delay?: number; immediate?: boolean }) {
  const transition = { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] as const };
  if (immediate) {
    return (
      <motion.div
        className={className}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={transition}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={transition}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export const glass = "bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl";
export const glowBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-6 py-3 text-sm font-semibold text-white shadow-[0_0_40px_rgba(225,29,72,0.4)] transition hover:bg-[#be123c] hover:shadow-[0_0_55px_rgba(225,29,72,0.55)]";
export const glassBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur-xl transition hover:bg-white/10";
