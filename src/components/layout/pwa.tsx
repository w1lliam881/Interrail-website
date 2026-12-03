"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { WifiOff } from "lucide-react";
import { useI18n } from "@/i18n/provider";

/** Registers the service worker (production only) and shows a calm notice while offline. */
export function Pwa() {
  const { t } = useI18n();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const on = () => setOffline(!navigator.onLine);
    on();
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
    };
  }, []);

  return (
    <AnimatePresence>
      {offline && (
        <motion.div
          role="status"
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -40, opacity: 0 }}
          className="fixed inset-x-0 top-0 z-[70] flex justify-center p-2"
        >
          <p className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2 text-sm text-ivory shadow-lift">
            <WifiOff className="size-4 text-sand" aria-hidden /> {t.offline}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
