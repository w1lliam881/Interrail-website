"use client";

import { useState } from "react";
import { Ticket } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { passById, suggestPasses, type PassOption } from "@/features/pass/catalog";
import { tripActions } from "@/features/trips/store";
import type { Trip } from "@/features/trips/schema";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function usePassName() {
  const { t } = useI18n();
  return (o: PassOption) => (o.kind === "flexi" ? t.pass.flexi(o.travelDays!, o.months!) : t.pass.cont(o));
}

/** Suggests Interrail Global Passes from the trip's travel days, and lets the user record their own pass. */
export function PassSection({ trip, travelDays, tripDays }: { trip: Trip; travelDays: number; tripDays: number }) {
  const { t } = useI18n();
  const p = t.pass;
  const name = usePassName();
  const suggestions = suggestPasses(travelDays, tripDays);
  const mine = trip.pass ? passById[trip.pass.type] : null;
  const [validFrom, setValidFrom] = useState(trip.pass?.validFrom ?? "");
  const [notes, setNotes] = useState(trip.pass?.notes ?? "");

  return (
    <section className="mt-14 border-t border-line pt-8" aria-labelledby="pass-h">
      <h2 id="pass-h" className="font-serif text-3xl text-night">{p.title}</h2>
      {!suggestions.length ? (
        <p className="mt-2 text-ink/75">{p.none}</p>
      ) : (
        <>
          <p className="mt-2 text-ink/75">{p.body(tripDays, travelDays)}</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-3">
            {suggestions.map((s) => {
              const chosen = trip.pass?.type === s.option.id;
              return (
                <li key={s.option.id} className={cn("relative flex flex-col rounded-md border p-4", chosen ? "border-forest bg-mint/50" : s.fit === "best" ? "border-night/30 bg-paper" : "border-line")}>
                  <span className={cn("self-start rounded-full px-2 py-0.5 text-[11px] font-medium", s.fit === "best" ? "bg-signal text-white" : "bg-bg text-ink/80")}>{p.fits[s.fit]}</span>
                  <p className="mt-3 text-xs text-muted">{p.globalPass}</p>
                  <p className="font-serif text-lg leading-snug text-night">{name(s.option)}</p>
                  <button
                    onClick={() => tripActions.setPass(trip.id, { type: s.option.id, validFrom, notes })}
                    disabled={chosen}
                    className="mt-auto pt-4 text-left text-sm text-night underline decoration-line underline-offset-4 hover:decoration-signal disabled:no-underline disabled:text-forest-light"
                  >
                    {chosen ? `✓ ${p.mine}` : p.choose}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-muted">{p.disclaimer}</p>
        </>
      )}

      {mine && trip.pass && (
        <div className="mt-6 rounded-md bg-paper p-4">
          <p className="flex items-center gap-2 font-medium text-night"><Ticket className="size-4 text-signal" aria-hidden /> {p.mine}: {name(mine)}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-[12rem_1fr]">
            <label className="text-xs text-muted">{p.validFrom}
              <input type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} className="mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-2 text-sm text-night outline-none focus:border-night" />
            </label>
            <label className="text-xs text-muted">{p.notes}
              <input value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} className="mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-2 text-sm text-night outline-none focus:border-night" />
            </label>
          </div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={() => tripActions.setPass(trip.id, { type: trip.pass!.type, validFrom, notes })}>{p.save}</Button>
            <Button size="sm" variant="ghost" onClick={() => tripActions.setPass(trip.id, null)}>{p.remove}</Button>
          </div>
          <p className="mt-3 text-xs text-muted">{p.railPlanner}</p>
        </div>
      )}
    </section>
  );
}
