"use client";

import { useMemo, useState } from "react";
import { Ticket, TrainFront } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { passById, passOptions, suggestPasses, type PassOption } from "@/features/pass/catalog";
import { passCheck, tripCalendar } from "@/features/trips/journey";
import { dropCandidates } from "@/features/route/candidates";
import { destinationById } from "@/features/destinations/data";
import { formatDate } from "@/i18n/provider";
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
      <PassUsage trip={trip} />
      {mine ? null : !suggestions.length ? (
        <p className="mt-2 text-ink/75">{p.none}</p>
      ) : (
        <>
          <p className="mt-2 text-ink/75">{p.body(tripDays, travelDays)}</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-3">
            {suggestions.map((s) => {
              const chosen = trip.pass?.type === s.option.id;
              return (
                <li key={s.option.id} className={cn("relative flex flex-col rounded-md border p-4", chosen ? "border-signal bg-mint" : s.fit === "best" ? "border-night/30 bg-paper" : "border-line")}>
                  <span className={cn("self-start rounded-full px-2 py-0.5 text-[11px] font-medium", s.fit === "best" ? "bg-rail text-white" : "bg-bg text-ink/80")}>{p.fits[s.fit]}</span>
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
          <label className="mt-3 flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={trip.planning.passPurchased} onChange={(e) => tripActions.update(trip.id, { planning: { ...trip.planning, passPurchased: e.target.checked } })} className="size-4 accent-[#29483c]" />
            {p.purchased}
          </label>
          <p className="mt-3 text-xs text-muted">{p.railPlanner}</p>
        </div>
      )}
      <label className="mt-6 block max-w-sm text-xs text-muted">{p.pickAny}
        <select value={trip.pass?.type ?? ""} onChange={(e) => tripActions.setPass(trip.id, e.target.value ? { type: e.target.value, validFrom: trip.pass?.validFrom ?? trip.startDate, notes: trip.pass?.notes ?? "" } : null)} className="mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-2 text-sm text-night">
          <option value="">{p.noPass}</option>
          {passOptions.map((o) => <option key={o.id} value={o.id}>{name(o)}</option>)}
        </select>
      </label>
    </section>
  );
}

/**
 * How the trip uses the chosen pass: travel days used and left, which calendar days are travel days, and – if the
 * route needs more than the pass allows – why, with concrete ways out. Never changes the route by itself.
 */
function PassUsage({ trip }: { trip: Trip }) {
  const { t, locale } = useI18n();
  const p = t.pass;
  const name = usePassName();
  const check = useMemo(() => passCheck(trip), [trip]);
  const days = useMemo(() => tripCalendar(trip), [trip]);
  if (!trip.stops.length) return null;
  const limited = check.allowed !== Infinity;
  const over = check.travelDays > check.allowed;
  const drops = over ? dropCandidates(trip.originId, trip.stops.map((x) => x.destinationId), check.roundTrip, Math.min(2, check.travelDays - check.allowed + 1)) : [];
  const bigger = over ? passOptions.find((o) => o.kind === "flexi" && o.travelDays! >= check.travelDays && o.windowDays >= check.tripDays) : null;
  const fd = (d: string) => formatDate(d, locale, { weekday: "short", day: "numeric", month: "short" });
  return (
    <div className="mt-4">
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className={cn("font-serif text-4xl", over || !check.withinValidity ? "text-signal" : "text-night")}>{limited ? p.usage(check.travelDays, check.allowed) : p.usageFree(check.travelDays)}</span>
        <span className="text-sm text-muted">
          {check.pass ? name(check.pass) : p.noPassYet}
          {limited && !over && ` · ${p.left(check.remaining)}`}
          {` · ${check.roundTrip ? p.withReturn : p.withoutReturn}`}
        </span>
      </p>
      <ol className="mt-4 flex flex-wrap gap-1" aria-label={p.calendar}>
        {days.map((d) => (
          <li key={d.date} title={`${fd(d.date)} – ${d.travel ? p.travelDay : p.stayDay}${d.place ? ` · ${destinationById[d.place]?.name[locale] ?? ""}` : ""}`}
            className={cn("grid h-11 w-9 place-items-center rounded-sm text-[10px] leading-tight", d.travel ? "bg-rail text-white" : "bg-paper text-ink/70")}>
            <span className="text-center">{formatDate(d.date, locale, { day: "numeric" })}<br />{d.travel ? <TrainFront className="mx-auto size-3" aria-hidden /> : <span aria-hidden>·</span>}</span>
            <span className="sr-only">{fd(d.date)}: {d.travel ? p.travelDay : p.stayDay}</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-rail" aria-hidden />{p.travelDay}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-paper ring-1 ring-line" aria-hidden />{p.stayDay}</span>
        <span>{p.dayRule}</span>
      </p>
      {(over || !check.withinValidity) && (
        <div className="mt-4 rounded-md border border-signal/40 p-4 text-sm" role="status">
          {over && <p className="text-signal">{t.planner.overPass(check.travelDays, check.allowed)}</p>}
          {!check.withinValidity && <p className="text-signal">{p.validityShort(check.tripDays, check.pass!.windowDays)}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {drops.map((id) => {
              const stop = trip.stops.find((x) => x.destinationId === id);
              return stop && (
                <button key={id} type="button" onClick={() => tripActions.removeStop(trip.id, stop.id)} className="rounded-full border border-line px-3 py-1 text-xs hover:border-sand">{t.planner.dropPlace(destinationById[id]?.name[locale] ?? id)}</button>
              );
            })}
            {bigger && <button type="button" onClick={() => tripActions.setPass(trip.id, { type: bigger.id, validFrom: trip.pass?.validFrom ?? trip.startDate, notes: trip.pass?.notes ?? "" })} className="rounded-full border border-line px-3 py-1 text-xs hover:border-sand">{t.planner.switchPass(name(bigger))}</button>}
          </div>
          <p className="mt-2 text-xs text-muted">{p.overNote}</p>
        </div>
      )}
    </div>
  );
}
