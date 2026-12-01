"use client";

import Link from "next/link";
import { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { useDemo } from "@/features/demo/store";
import { applyRecommendation, dismissRecommendation, recommendationsFor, restoreRecommendation, type RecKind } from "@/features/trips/recommendations";
import type { Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { wsCopy } from "./workspace-copy";

const kindLabel: Record<RecKind, { sv: string; en: string }> = {
  gem: { sv: "Hidden Gem", en: "Hidden Gem" },
  interest: { sv: "Dina intressen", en: "Your interests" },
  order: { sv: "Ordning", en: "Order" },
  budget: { sv: "Budget", en: "Budget" },
  freeDay: { sv: "Ledig dag", en: "Free day" },
};

/** Smart, local recommendations. Accept performs the change (with Undo); Dismiss hides it for this trip. */
export function RecommendationList({ trip, limit = 4 }: { trip: Trip; limit?: number }) {
  const { locale } = useI18n();
  const c = useCopy(wsCopy).ov;
  const interests = useDemo((s) => s.profile.interests);
  const list = useMemo(() => recommendationsFor(trip, interests, locale).slice(0, limit), [trip, interests, locale, limit]);

  if (!list.length) return <p className="text-sm text-muted">{c.noReco}</p>;
  return (
    <ul className="divide-y divide-line border-y border-line" data-testid="recommendations">
      <AnimatePresence initial={false}>
        {list.map((r) => (
          <motion.li key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} className="grid grid-cols-[3.5rem_1fr] gap-4 py-4 sm:grid-cols-[4.5rem_1fr]" data-rec={r.kind}>
            {r.photo ? (
              <Photo id={r.photo} alt="" className="aspect-square [&>div]:rounded-sm" sizes="72px" />
            ) : (
              <span className="grid aspect-square place-items-center rounded-sm border border-line font-serif text-2xl text-signal" aria-hidden>
                {r.kind === "order" ? "⇅" : "€"}
              </span>
            )}
            <div className="min-w-0">
              <p className="meta text-muted">{kindLabel[r.kind][locale]}</p>
              <p className="mt-0.5 font-serif text-lg leading-snug text-night">
                {r.href ? <Link href={r.href} className="hover:text-signal">{r.title[locale]}</Link> : r.title[locale]}
              </p>
              <p className="mt-1 text-sm text-ink/80">{r.body[locale]}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                  onClick={() => {
                    const undo = applyRecommendation(trip.id, r, locale);
                    if (undo) toast(c.accepted, { actionLabel: c.undo, action: undo });
                  }}
                  className="rounded-sm bg-rail px-3.5 py-1.5 text-sm font-medium text-white hover:bg-rail-dark"
                >
                  {r.accept[locale]}
                </button>
                <button
                  onClick={() => {
                    dismissRecommendation(trip.id, r.id);
                    toast(c.dismissed, { actionLabel: c.undo, action: () => restoreRecommendation(trip.id, r.id) });
                  }}
                  className="text-sm text-muted hover:text-night"
                >
                  {c.dismiss}
                </button>
              </div>
            </div>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
