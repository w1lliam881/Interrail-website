"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CircleUserRound } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useAuth } from "@/features/auth/provider";
import { importLocalTrips, localTripsForImport, retrySync, useSyncState } from "@/features/trips/store";
import { cn } from "@/lib/utils";

/** Save state + account entry point for the app header. */
export function AccountStatus() {
  const { t } = useI18n();
  const { user, enabled, ready } = useAuth();
  const { state, mode } = useSyncState();

  return (
    <div className="flex items-center gap-3">
      <p className={cn("meta hidden items-center gap-1.5 sm:flex", state === "error" ? "text-signal" : "text-muted")} aria-live="polite">
        <span className={cn("size-1.5 rounded-full", state === "error" ? "bg-signal" : state === "saving" ? "animate-pulse bg-sand" : "bg-sage")} aria-hidden />
        {mode === "local" ? t.sync.local : state === "saving" ? t.sync.saving : state === "error" ? t.sync.error : t.sync.saved}
        {state === "error" && (
          <button onClick={retrySync} className="underline underline-offset-2">{t.sync.retry}</button>
        )}
      </p>
      {enabled && ready && (
        <Link
          href={user ? "/app/profile" : "/login"}
          className={cn("flex items-center gap-1.5 rounded-full text-sm", user ? "text-night" : "border border-night/20 px-3 py-1.5 hover:border-night")}
          aria-label={user ? t.auth.account : t.auth.guest}
        >
          {user ? <CircleUserRound className="size-6" strokeWidth={1.5} aria-hidden /> : t.auth.guest}
        </Link>
      )}
    </div>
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
                className="rounded-full bg-signal px-4 py-1.5 font-medium hover:bg-[#ad4824]"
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
