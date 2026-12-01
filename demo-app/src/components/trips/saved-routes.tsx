"use client";

import { useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { evaluate } from "@/features/rail/engine";
import { tripActions } from "@/features/trips/store";
import type { Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { useHours } from "./route-insights";

/** Saved route alternatives: compare at a glance, switch with Undo. */
export function SavedRoutes({ trip }: { trip: Trip }) {
  const { t, locale } = useI18n();
  const a = t.alternatives;
  const hours = useHours();
  const indicative = (ids: string[]) => {
    const legs = evaluate([trip.originId, ...ids]).legs.filter((l) => l.status !== "estimated");
    return legs.length ? hours(legs.reduce((x, l) => x + l.minutes[0], 0), legs.reduce((x, l) => x + l.minutes[1], 0)) : null;
  };

  return (
    <section className="mt-12 border-t border-line pt-8" aria-labelledby="alt-h">
      <h2 id="alt-h" className="font-serif text-3xl text-night">{a.title}</h2>
      <p className="mt-2 text-sm text-ink/75">{a.body}</p>
      {trip.savedRoutes.length > 0 && (
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {trip.savedRoutes.map((r) => {
            const nights = r.stops.reduce((x, s) => x + s.nights, 0);
            const rail = indicative(r.stops.map((s) => s.destinationId));
            return (
              <li key={r.id} className="py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-medium text-night">{r.name}</p>
                  <p className="text-sm text-muted">{a.summary(r.stops.length, nights)}{rail ? ` · ${rail}` : ""}</p>
                </div>
                <p className="mt-1 text-sm text-ink/75">{r.stops.map((s) => destinationById[s.destinationId]?.name[locale] ?? s.destinationId).join(" → ")}</p>
                <div className="mt-2 flex gap-4 text-sm">
                  <button
                    onClick={() => {
                      const before = trip.stops;
                      tripActions.applyRoute(trip.id, r.stops);
                      toast(a.applied(r.name), { actionLabel: t.journey.undo, action: () => tripActions.reorderStops(trip.id, before) });
                    }}
                    className="font-medium text-night underline decoration-signal underline-offset-4"
                  >
                    {a.use}
                  </button>
                  <button onClick={() => tripActions.removeSavedRoute(trip.id, r.id)} className="text-muted hover:text-signal">{a.remove}</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {trip.stops.length > 0 && (
        <button
          onClick={() => {
            tripActions.saveRoute(trip.id, a.savedName(trip.savedRoutes.length + 1));
            toast(a.saved);
          }}
          className="mt-5 text-sm text-night underline decoration-line underline-offset-4 hover:decoration-signal"
        >
          {a.saveCurrent}
        </button>
      )}
    </section>
  );
}
