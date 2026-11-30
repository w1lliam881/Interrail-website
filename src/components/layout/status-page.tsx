"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/provider";
import { Photo } from "@/components/ui/photo";

/** Full-bleed, on-brand page for 404 and unexpected errors. */
export function StatusPage({ kind, onRetry }: { kind: "notFound" | "error"; onRetry?: () => void }) {
  const { t } = useI18n();
  const e = t.errors;
  return (
    <main className="relative grid min-h-dvh place-items-end overflow-hidden text-white">
      <Photo id="lauterbrunnen" alt="" priority sizes="100vw" className="absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-t from-night via-night/50 to-night/10" aria-hidden />
      <div className="relative mx-auto w-full max-w-7xl px-4 pb-16 sm:px-8">
        <h1 className="max-w-3xl font-serif text-[clamp(2.5rem,6vw,4.75rem)] leading-[1]">{kind === "notFound" ? e.notFoundTitle : e.errorTitle}</h1>
        <p className="mt-4 max-w-lg text-lg text-white/80">{kind === "notFound" ? e.notFoundBody : e.errorBody}</p>
        <div className="mt-8 flex gap-4">
          {onRetry && (
            <button onClick={onRetry} className="rounded-full bg-signal px-6 py-3 font-medium hover:bg-[#9c3f1e]">{e.retry}</button>
          )}
          <Link href="/" className="rounded-full border border-white/40 px-6 py-3 font-medium hover:bg-white/10">{e.home}</Link>
        </div>
      </div>
    </main>
  );
}
