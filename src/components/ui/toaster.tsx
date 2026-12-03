"use client";

import { AnimatePresence, motion } from "framer-motion";
import { dismissToast, useToast } from "@/features/ui/toast";

export function Toaster() {
  const t = useToast();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex justify-center px-4 md:bottom-8" aria-live="polite">
      <AnimatePresence>
        {t && (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-auto flex items-center gap-5 rounded-full border border-line bg-paper py-2.5 pl-5 pr-2.5 text-sm text-night shadow-lift"
          >
            <span>{t.message}</span>
            {t.action && (
              <button
                onClick={() => {
                  t.action?.();
                  dismissToast();
                }}
                className="rounded-full bg-rail px-3.5 py-1.5 font-medium text-white hover:bg-forest-dark"
              >
                {t.actionLabel}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
