"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Dices, RotateCcw } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import type { Tag } from "@/features/destinations/data";
import { useDemo } from "@/features/demo/store";
import { resolveItem } from "@/features/demo/items";
import { refKey } from "@/features/demo/types";
import { pickSurprise, surpriseCandidates, type SurpriseInput, type SurprisePick } from "@/features/explore/surprise";
import { AddToTripButton, SaveButton } from "@/components/actions/item-actions";
import { Dialog } from "@/components/ui/dialog";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { exploreCopy } from "./copy";

const TAGS: Tag[] = ["mountains", "coast", "nature", "scenic", "city", "culture", "food", "nightlife"];

export function SurpriseMe({ open, onClose }: { open: boolean; onClose: () => void }) {
  const c = useCopy(exploreCopy);
  const { t, locale } = useI18n();
  const profileInterests = useDemo((s) => s.profile.interests);
  const [input, setInput] = useState<SurpriseInput>(() => ({ interests: profileInterests.slice(0, 2), budget: 2, month: new Date().getMonth() + 1, days: "week" }));
  const [pick, setPick] = useState<SurprisePick | null>(null);
  const [none, setNone] = useState(false);
  const shown = useRef(new Set<string>());
  const cands = useMemo(() => surpriseCandidates(input), [input]);

  const draw = () => {
    let p = pickSurprise(cands, shown.current);
    if (!p && shown.current.size) {
      shown.current.clear();
      p = pickSurprise(cands, shown.current);
    }
    setNone(!p);
    setPick(p);
    if (p) shown.current.add(refKey(p.ref));
  };
  const view = pick ? resolveItem(pick.ref, locale) : null;
  const toggleTag = (tg: Tag) => setInput((s) => ({ ...s, interests: s.interests.includes(tg) ? s.interests.filter((x) => x !== tg) : [...s.interests, tg] }));
  const chip = (on: boolean) => cn("rounded-full border px-3 py-1.5 text-sm transition-colors", on ? "border-night bg-night text-paper" : "border-line text-ink hover:border-night");
  const month = c.months[input.month - 1];

  return (
    <Dialog open={open} onClose={onClose} title={c.surpriseTitle} description={pick ? undefined : c.surpriseBody} size="lg" closeLabel={c.close}>
      <AnimatePresence mode="wait">
        {!pick ? (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <fieldset>
              <legend className="meta text-muted">{c.interests}</legend>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TAGS.map((tg) => <button key={tg} type="button" onClick={() => toggleTag(tg)} aria-pressed={input.interests.includes(tg)} className={chip(input.interests.includes(tg))}>{t.tags[tg]}</button>)}
              </div>
            </fieldset>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <fieldset>
                <legend className="meta text-muted">{c.budget}</legend>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {([1, 2, 3] as const).map((b) => <button key={b} type="button" onClick={() => setInput((s) => ({ ...s, budget: b }))} aria-pressed={input.budget === b} className={chip(input.budget === b)}>{"€".repeat(b)} · {c.budgetLevels[b - 1]}</button>)}
                </div>
              </fieldset>
              <label className="block">
                <span className="meta text-muted">{c.month}</span>
                <select value={input.month} onChange={(e) => setInput((s) => ({ ...s, month: Number(e.target.value) }))} className="mt-2 block w-full rounded-sm border border-line bg-surface px-3 py-2.5 text-sm text-night outline-none focus:border-night">
                  {c.months.map((m, i) => <option key={m} value={i + 1}>{m[0].toUpperCase() + m.slice(1)}</option>)}
                </select>
              </label>
            </div>
            <fieldset className="mt-5">
              <legend className="meta text-muted">{c.tripLength}</legend>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(["short", "week", "long"] as const).map((d) => <button key={d} type="button" onClick={() => setInput((s) => ({ ...s, days: d }))} aria-pressed={input.days === d} className={chip(input.days === d)}>{c.lengths[d]}</button>)}
              </div>
            </fieldset>
            {none && <p className="mt-5 rounded-sm bg-surface p-3 text-sm text-ink" role="status">{c.surpriseNone}</p>}
            <button onClick={draw} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-rail text-sm font-medium text-white hover:bg-rail-dark">
              <Dices className="size-4" aria-hidden /> {c.surpriseGo}
            </button>
            <p className="mt-2 text-center text-xs text-muted">{c.budgetNote}</p>
          </motion.div>
        ) : (
          <motion.div key={refKey(pick.ref)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
            {view && (
              <div className="grid gap-5 sm:grid-cols-[1.1fr_1fr]">
                <Link href={view.href} className="group block overflow-hidden rounded-sm" onClick={onClose}>
                  <Photo id={view.photo} alt={view.title} className="aspect-[4/5]" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 640px) 100vw, 360px" />
                </Link>
                <div className="flex flex-col">
                  <p className="meta text-signal">{pick.ref.kind === "gem" ? c.kinds.gem : c.kinds.destination}</p>
                  <h3 className="mt-1 font-serif text-4xl leading-tight text-night">{view.title}</h3>
                  <p className="text-sm text-muted">{view.subtitle}</p>
                  <p className="meta mt-5 text-muted">{c.surpriseWhy}</p>
                  <ul className="mt-2 space-y-1.5 text-sm text-ink">
                    {pick.matched.interests.length > 0 && <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-forest-light" aria-hidden />{c.surpriseMatchInterest(pick.matched.interests.map((x) => t.tags[x].toLowerCase()).join(", "))}</li>}
                    <li className="flex gap-2"><Check className={cn("mt-0.5 size-4 shrink-0", pick.matched.inSeason ? "text-forest-light" : "text-muted")} aria-hidden />{pick.matched.inSeason ? c.surpriseInSeason(month) : c.surpriseOffSeason(month)}</li>
                    <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-forest-light" aria-hidden />{c.surpriseBudget}</li>
                    {pick.matched.connections > 0 && <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-forest-light" aria-hidden />{c.surpriseConnections(pick.matched.connections)}</li>}
                  </ul>
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
                    <AddToTripButton item={pick.ref} variant="solid" />
                    <SaveButton item={pick.ref} label />
                    <Link href={view.href} onClick={onClose} className="inline-flex h-10 items-center gap-1 px-2 text-sm font-medium text-night underline decoration-line underline-offset-4 hover:decoration-signal">{c.open} <ArrowRight className="size-3.5" aria-hidden /></Link>
                  </div>
                </div>
              </div>
            )}
            <div className="mt-6 grid grid-cols-2 gap-2 border-t border-line pt-4">
              <button onClick={() => setPick(null)} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line text-sm text-night hover:border-night"><RotateCcw className="size-4" aria-hidden /> {c.surpriseBack}</button>
              <button onClick={draw} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-night text-sm font-medium text-paper hover:bg-pine"><Dices className="size-4" aria-hidden /> {c.surpriseAgain}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Dialog>
  );
}
