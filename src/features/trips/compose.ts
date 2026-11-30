"use client";

import type { Locale } from "@/i18n/provider";
import { optimiseOrder } from "@/features/rail/engine";
import { tripActions } from "./store";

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
