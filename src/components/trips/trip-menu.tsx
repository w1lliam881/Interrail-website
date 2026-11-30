"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { tripActions } from "@/features/trips/store";
import { exportIcs, exportJson } from "@/features/trips/export";
import type { Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { cn } from "@/lib/utils";

/** Small menu for secondary trip actions: duplicate and export. */
export function TripMenu({ trip, light = false, className }: { trip: Trip; light?: boolean; className?: string }) {
  const { t, locale } = useI18n();
  const c = t.collection;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const item = "block w-full px-4 py-2.5 text-left text-sm text-ink hover:bg-bg";
  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={c.more}
        className={cn("grid size-9 place-items-center rounded-full transition-colors", light ? "bg-night/30 text-white backdrop-blur hover:bg-night/50" : "text-muted hover:bg-night/5 hover:text-night")}
      >
        <MoreHorizontal className="size-5" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-11 z-30 w-56 overflow-hidden rounded-md border border-line bg-paper py-1 shadow-lift" onClick={(e) => e.stopPropagation()}>
          <button role="menuitem" className={item} onClick={(e) => { e.preventDefault(); const copy = tripActions.duplicate(trip.id, c.copySuffix); setOpen(false); if (copy) { toast(c.duplicated); router.push(`/app/trips/${copy.id}`); } }}>{c.duplicate}</button>
          <button role="menuitem" className={item} onClick={(e) => { e.preventDefault(); exportIcs(trip, locale); setOpen(false); }}>{c.exportIcs}</button>
          <button role="menuitem" className={item} onClick={(e) => { e.preventDefault(); exportJson(trip); setOpen(false); }}>{c.exportJson}</button>
        </div>
      )}
    </div>
  );
}
