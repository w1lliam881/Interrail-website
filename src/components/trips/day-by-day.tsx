"use client";

import { useMemo, useState } from "react";
import { formatDate, useI18n } from "@/i18n/provider";
import { dName } from "@/features/destinations/util";
import { buildDays } from "@/features/trips/itinerary";
import { tripActions } from "@/features/trips/store";
import type { RoutePoint } from "@/features/trips/route";
import type { Trip } from "@/features/trips/schema";
import { Photo } from "@/components/ui/photo";
import { getLeg } from "@/features/rail/engine";
import { useHours } from "./route-insights";

/** The trip day by day, grouped by where you sleep. Derived from the route only. */
export function DayByDay({ trip, route, onSelect }: { trip: Trip; route: RoutePoint[]; onSelect: (i: number) => void }) {
  const { t, locale } = useI18n();
  const j = t.journey;
  const hours = useHours();
  const days = useMemo(() => buildDays(route), [route]);
  if (!days.length) return <p className="mt-8 text-ink/70">{j.emptyDays}</p>;

  // Group consecutive days by stop index.
  const groups: { stopIndex: number; days: typeof days }[] = [];
  for (const d of days) {
    const g = groups[groups.length - 1];
    if (g && g.stopIndex === d.stopIndex) g.days.push(d);
    else groups.push({ stopIndex: d.stopIndex, days: [d] });
  }

  return (
    <div className="mt-6 space-y-12">
      {groups.map((g) => {
        const p = route[g.stopIndex];
        const city = dName(p.destination, locale);
        const stop = trip.stops.find((s) => s.id === p.stopId);
        return (
          <section key={`${g.stopIndex}-${g.days[0].date}`}>
            {g.stopIndex > 0 ? (
              <button onClick={() => onSelect(g.stopIndex)} className="group relative block w-full overflow-hidden rounded-sm text-left text-white">
                <Photo id={p.destination.id} alt={city} className="[&>div]:aspect-[21/9]" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 1024px) 100vw, 50vw" />
                <span className="absolute inset-0 bg-gradient-to-t from-night/80 to-transparent" aria-hidden />
                <span className="absolute bottom-3 left-4 right-4 flex items-baseline justify-between gap-3">
                  <span className="font-serif text-3xl">{city}</span>
                  <span className="text-sm text-white/75">{t.story.nights(p.nights)}</span>
                </span>
              </button>
            ) : null}
            <ol className="mt-2 divide-y divide-line">
              {g.days.map((d) => (
                <li key={d.date} className="grid grid-cols-[6.5rem_1fr] gap-4 py-3.5 sm:grid-cols-[8rem_1fr]">
                  <time dateTime={d.date} className="text-sm capitalize text-muted">
                    {formatDate(d.date, locale, { weekday: "short", day: "numeric", month: "short" })}
                  </time>
                  <div className="space-y-1">
                    {d.entries.filter((e) => !(e.kind === "depart" && d.entries.some((x) => x.kind === "arrive"))).map((e, k) => (
                      <p key={k} className={e.kind === "arrive" || e.kind === "depart" || e.kind === "end" ? "text-night" : "text-ink/75"}>
                        {e.kind === "depart" && j.departFrom(dName(e.city, locale))}
                        {e.kind === "arrive" && (e.passThrough ? j.passThrough(dName(e.city, locale)) : j.arriveFrom(dName(e.from, locale)))}
                        {e.kind === "arrive" && (() => {
                          const l = getLeg(e.from.id, e.city.id);
                          return <span className="text-muted"> · {hours(l.minutes[0], l.minutes[1])}{l.kind === "rough" ? " *" : ""}</span>;
                        })()}
                        {e.kind === "stay" && j.fullDay(dName(e.city, locale), e.dayNumber)}
                        {e.kind === "end" && j.endIn(dName(e.city, locale))}
                      </p>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
            {g.days.some((d) => d.entries.some((e) => e.kind === "arrive")) && g.stopIndex === groups[0].stopIndex && (
              <p className="mt-2 text-xs text-muted">{t.engine.legend}</p>
            )}
            {stop && <StopNotes tripId={trip.id} stopId={stop.id} initial={stop.note} label={j.notes(city)} placeholder={j.notesPh} />}
          </section>
        );
      })}
    </div>
  );
}

function StopNotes({ tripId, stopId, initial, label, placeholder }: { tripId: string; stopId: string; initial: string; label: string; placeholder: string }) {
  const [value, setValue] = useState(initial);
  return (
    <label className="mt-3 block">
      <span className="sr-only">{label}</span>
      <textarea
        value={value}
        maxLength={500}
        rows={2}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => value !== initial && tripActions.updateStop(tripId, stopId, { note: value })}
        className="w-full resize-y rounded-sm border border-transparent bg-paper px-3 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-line"
      />
    </label>
  );
}
