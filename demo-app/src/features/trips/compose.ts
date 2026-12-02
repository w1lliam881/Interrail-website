"use client";

import type { Locale } from "@/i18n/provider";
import { optimiseOrder } from "@/features/rail/engine";
import { tripActions, uid } from "./store";

/** Creates a trip from a set of places, ordered by the route engine (used by Discover themes). */
export function createTripFrom(opts: { name: string; originId: string; ids: string[]; locale: Locale; nights?: number }) {
  const trip = tripActions.create({
    name: opts.name,
    startDate: (() => {
      const d = new Date();
      d.setDate(d.getDate() + 60);
      return d.toISOString().slice(0, 10);
    })(),
    originId: opts.originId,
    budget: 0,
    currency: opts.locale === "sv" ? "SEK" : "EUR",
    preferences: [],
  });
  const others = opts.ids.filter((id) => id !== opts.originId);
  optimiseOrder(opts.originId, others, "balanced").forEach((i) => tripActions.addStop(trip.id, others[i], opts.nights ?? 2));
  return trip.id;
}

/** Creates a trip keeping the given order and nights (example journeys, planner suggestions). */
export function createTripFromStops(opts: {
  name: string; originId: string; stops: { destinationId: string; nights: number }[]; locale: Locale; startDate?: string; travellers?: number;
}) {
  const trip = tripActions.create({
    name: opts.name,
    startDate: opts.startDate ?? (() => {
      const d = new Date();
      d.setDate(d.getDate() + 60);
      return d.toISOString().slice(0, 10);
    })(),
    originId: opts.originId,
    budget: 0,
    currency: opts.locale === "sv" ? "SEK" : "EUR",
    preferences: [],
    travellers: opts.travellers,
  });
  tripActions.update(trip.id, { stops: opts.stops.filter((s) => s.destinationId !== opts.originId).map((s) => ({ id: uid(), destinationId: s.destinationId, nights: s.nights, note: "" })) });
  return trip.id;
}
