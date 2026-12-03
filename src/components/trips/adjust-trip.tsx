"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { formatCurrency, formatDate, useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { adjustOptions, preview, type AdjustOption } from "@/features/trips/adjust";
import { tripEndDate } from "@/features/trips/route";
import { tripActions } from "@/features/trips/store";
import type { Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { cn } from "@/lib/utils";

/**
 * "Adjust the trip": change length or budget and see concrete options – which places and nights change, the new
 * end date, travel days and estimate – before anything is applied. The user always decides.
 */
export function AdjustTrip({ trip, onClose }: { trip: Trip; onClose: () => void }) {
  const { t, locale } = useI18n();
  const a = t.adjust;
  const nights = trip.stops.reduce((x, s) => x + s.nights, 0);
  const [days, setDays] = useState(nights + 1);
  const [budget, setBudget] = useState(trip.budget ? String(trip.budget) : "");
  const budgetN = Math.max(0, Number(budget.replace(/\s/g, "")) || 0);
  const options = useMemo(() => adjustOptions(trip, days, budgetN), [trip, days, budgetN]);
  const [pick, setPick] = useState<AdjustOption["id"] | null>(null);
  const chosen = options.find((o) => o.id === pick) ?? null;
  const money = (n: number) => formatCurrency(Math.round(n), trip.currency, locale);
  const name = (id: string) => (destinationById[id] ? dName(destinationById[id], locale) : id);

  const apply = (o: AdjustOption | null) => {
    const before = trip;
    tripActions.update(trip.id, { ...(o ? { stops: o.stops, planning: { ...trip.planning, ...o.planning } } : {}), budget: budgetN || trip.budget });
    toast(a.applied, { actionLabel: t.journey.undo, action: () => tripActions.update(trip.id, { stops: before.stops, budget: before.budget, planning: before.planning }) });
    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div className="fixed inset-0 z-50 bg-deep/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div role="dialog" aria-modal="true" aria-labelledby="adjust-h" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
        className="fixed inset-x-0 bottom-0 z-50 max-h-[90svh] overflow-y-auto rounded-t-lg bg-paper p-6 shadow-lift sm:inset-x-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:w-[38rem] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="adjust-h" className="font-serif text-3xl text-night">{a.title}</h2>
            <p className="mt-1 text-sm text-muted">{a.body}</p>
          </div>
          <button onClick={onClose} aria-label={t.a11y.close} className="grid size-9 place-items-center rounded-full hover:bg-surface"><X className="size-5" aria-hidden /></button>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm text-muted">{a.days}
            <input type="number" min={2} max={60} value={days} onChange={(e) => { setDays(Math.min(60, Math.max(2, Number(e.target.value) || 2))); setPick(null); }} className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-2.5 text-night" />
          </label>
          <label className="text-sm text-muted">{a.budget(trip.currency)}
            <input inputMode="numeric" value={budget} onChange={(e) => { setBudget(e.target.value); setPick(null); }} placeholder={a.noBudget} className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-2.5 text-night" />
          </label>
        </div>

        {options.length === 0 ? (
          <p className="mt-5 text-sm text-ink">{days - 1 === nights ? a.noChange : a.none}</p>
        ) : (
          <fieldset className="mt-6">
            <legend className="text-sm font-medium text-night">{a.choose}</legend>
            <div className="mt-2 space-y-2">
              {options.map((o) => {
                const pv = preview(trip, o, budgetN);
                return (
                  <label key={o.id} className={cn("block cursor-pointer rounded-md border p-4 transition-colors", pick === o.id ? "border-forest bg-surface" : "border-line hover:border-olive")}>
                    <span className="flex items-start gap-3">
                      <input type="radio" name="adjust" checked={pick === o.id} onChange={() => setPick(o.id)} className="mt-1 accent-[#29483c]" />
                      <span className="flex-1">
                        <span className="block font-medium text-night">{a.options[o.id](o.added ? name(o.added) : o.removed ? name(o.removed) : o.planning?.budgetLevel ? t.budget.levels[o.planning.budgetLevel] : "")}</span>
                        <span className="mt-1 block text-xs text-muted">
                          {a.endsOn(formatDate(tripEndDate(pv.trip), locale, { day: "numeric", month: "short" }))} · {a.estimate(money(pv.estimate))}
                          {pv.pass.allowed !== Infinity && ` · ${t.pass.usage(pv.pass.travelDays, pv.pass.allowed)}`}
                          {!pv.pass.ok && <span className="text-signal"> · {a.passWarn}</span>}
                        </span>
                      </span>
                    </span>
                    {pick === o.id && (
                      <ul className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
                        {o.stops.map((s) => {
                          const old = trip.stops.find((x) => x.destinationId === s.destinationId);
                          return (
                            <li key={s.id} className="flex justify-between gap-3">
                              <span className={cn(!old && "font-medium text-forest")}>{!old && "+ "}{name(s.destinationId)}</span>
                              <span className="tabular-nums text-muted">{old && old.nights !== s.nights ? `${t.story.nights(old.nights)} → ` : ""}<span className="text-night">{t.story.nights(s.nights)}</span></span>
                            </li>
                          );
                        })}
                        {trip.stops.filter((s) => !o.stops.some((x) => x.destinationId === s.destinationId)).map((s) => (
                          <li key={s.id} className="flex justify-between gap-3 text-signal"><span>− {name(s.destinationId)}</span><span>{a.removedTag}</span></li>
                        ))}
                      </ul>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button onClick={onClose} className="rounded-full px-4 py-2.5 text-sm text-muted hover:text-night">{t.app.form.cancel}</button>
          {budgetN !== trip.budget && !chosen && <button onClick={() => apply(null)} className="rounded-full border border-line px-4 py-2.5 text-sm text-night hover:border-forest">{a.budgetOnly}</button>}
          <button onClick={() => apply(chosen)} disabled={!chosen} className="rounded-full bg-forest px-5 py-2.5 text-sm font-medium text-ivory hover:bg-forest-dark disabled:opacity-40">{a.apply}</button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
