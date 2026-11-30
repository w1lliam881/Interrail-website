"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useI18n } from "@/i18n/provider";
import { useAuth } from "@/features/auth/provider";
import { importLocalTrips, localTripsForImport, retrySync, useSyncState } from "@/features/trips/store";

/** Only speaks up when something went wrong – saving is otherwise silent. */
export function SyncError() {
  const { t } = useI18n();
  const { state } = useSyncState();
  if (state !== "error") return null;
  return (
    <p className="meta flex items-center gap-1.5 text-signal" role="alert">
      <span className="size-1.5 rounded-full bg-signal" aria-hidden />
      <span className="hidden sm:inline">{t.sync.error}</span>
      <button onClick={retrySync} className="underline underline-offset-2">{t.sync.retry}</button>
    </p>
  );
}

/** Offers to move trips saved in this browser into the signed-in account. */
export function ImportBanner() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [count, setCount] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => setCount(user ? localTripsForImport().length : 0), [user]);

  return (
    <AnimatePresence>
      {user && count > 0 && !dismissed && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden bg-night text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-8">
            <p><strong className="font-medium">{t.sync.importTitle(count)}</strong> <span className="text-white/70">{t.sync.importBody}</span></p>
            <div className="flex gap-2">
              <button onClick={() => setDismissed(true)} className="px-3 py-1.5 text-white/70 hover:text-white">{t.sync.later}</button>
              <button
                onClick={async () => {
                  await importLocalTrips();
                  setCount(0);
                }}
                className="rounded-full bg-signal px-4 py-1.5 font-medium hover:bg-[#9c3f1e]"
              >
                {t.sync.importAction}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
