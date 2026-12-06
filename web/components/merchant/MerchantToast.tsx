"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useState } from "react";

export function useMerchantToast() {
  const [message, setMessage] = useState<string | null>(null);

  const toast = useCallback((next: string) => {
    setMessage(next);
    window.setTimeout(() => {
      setMessage((current) => (current === next ? null : current));
    }, 2400);
  }, []);

  return { message, toast };
}

export function MerchantToast({ message }: { message: string | null }) {
  return (
    <AnimatePresence>
      {message ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          className="fixed bottom-6 right-6 z-50 rounded-xl border border-[#22c55e]/20 bg-[#101812]/95 px-4 py-3 text-sm text-white shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl"
        >
          {message}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
