"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { cn } from "@/lib/utils";

const KEY = "otr-guide-checklist";

/** The departure checklist. Ticked items are kept in localStorage only (no account needed, nothing is sent). */
export function Checklist() {
  const { t } = useI18n();
  const c = t.guidePage.checklist;
  const reduce = useReducedMotion();
  const [done, setDone] = useState<number[]>([]);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(v)) setDone(v.filter((x) => Number.isInteger(x) && x >= 0 && x < c.items.length));
    } catch {
      /* ignore a broken value */
    }
  }, [c.items.length]);

  const save = (next: number[]) => {
    setDone(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage may be unavailable (private mode) – the list still works for this visit */
    }
  };
  const toggle = (i: number) => save(done.includes(i) ? done.filter((x) => x !== i) : [...done, i].sort((a, b) => a - b));
  const total = c.items.length;
  // The line fills up to the n-th station for n ticked items (a progress meter, not a map of which items).
  const share = done.length ? (done.length - 1) / (total - 1) : 0;

  return (
    <div className="mt-6 rounded-lg border border-line bg-paper p-5 sm:p-6">
      {/* Progress as stations on a line */}
      <div className="relative" aria-hidden>
        <div className="absolute inset-x-2 top-1/2 h-0.5 -translate-y-1/2 bg-line-strong/60" />
        <motion.div
          className="absolute left-2 top-1/2 h-0.5 -translate-y-1/2 bg-forest"
          initial={false}
          animate={{ width: `calc((100% - 1rem) * ${share})` }}
          transition={reduce ? { duration: 0 } : { duration: 0.4, ease: "easeOut" }}
        />
        <ol className="relative flex justify-between">
          {c.items.map((_, i) => (
            <li key={i} className={cn("size-4 rounded-full border-2 transition-colors", i < done.length ? "border-forest bg-forest" : "border-line-strong bg-bg")} />
          ))}
        </ol>
      </div>
      <p className="mt-3 font-mono text-xs text-ink" aria-live="polite">{done.length === total ? c.allDone : c.progress(done.length, total)}</p>

      <ul className="mt-4 divide-y divide-line border-t border-line">
        {c.items.map((label, i) => {
          const on = done.includes(i);
          return (
            <li key={label}>
              <label className="flex cursor-pointer items-start gap-3 py-3">
                <input type="checkbox" checked={on} onChange={() => toggle(i)} className="peer sr-only" />
                <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-xs border transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest", on ? "border-forest bg-forest text-ivory" : "border-line-strong bg-surface")} aria-hidden>
                  {on && <Check className="size-3.5" />}
                </span>
                <span className={cn("text-night transition-colors", on && "text-muted line-through decoration-line-strong")}>{label}</span>
              </label>
            </li>
          );
        })}
      </ul>
      {done.length > 0 && (
        <button type="button" onClick={() => save([])} className="mt-3 text-sm text-ink underline underline-offset-4 hover:text-night">{c.reset}</button>
      )}
    </div>
  );
}
