"use client";

import { useMemo } from "react";
import { destinationById } from "@/features/destinations/data";
import type { Journey } from "@/features/journeys/journeys";
import { evaluate } from "@/features/route/metrics";
import { stopsEstimate } from "@/features/trips/estimate";
import type { Trip } from "@/features/trips/schema";

/** Shared facts about a journey: countries, nights, rail time over legs with network data, estimated legs. */
export function journeyFacts(j: Journey) {
  const ids = j.stops.map((s) => s.id);
  const metrics = evaluate(ids);
  const known = metrics.legs.filter((l) => l.status !== "estimated");
  const countries = [...new Set(ids.map((id) => destinationById[id]?.cc).filter(Boolean))] as string[];
  return {
    metrics,
    countries,
    nights: j.stops.reduce((a, s) => a + s.nights, 0),
    railMin: [known.reduce((a, l) => a + l.minutes[0], 0), known.reduce((a, l) => a + l.minutes[1], 0)] as [number, number],
    estimated: metrics.legs.length - known.length,
    reservations: metrics.legs.filter((l) => l.reservation === "required").length,
  };
}

/** Estimated per-person cost of a journey's stays at a budget level – the trip estimate's model, never a price. */
export function journeyBudget(j: Journey, level: Trip["planning"]["budgetLevel"], currency: string) {
  return stopsEstimate(j.stops.map((s) => ({ cc: destinationById[s.id]?.cc ?? "", nights: s.nights })), level, currency);
}

/** The currency we show estimates in outside a trip (same rule as the destination pages). */
export const browseCurrency = (locale: "sv" | "en") => (locale === "sv" ? "SEK" : "EUR");

export function useJourneyFacts(j: Journey) {
  return useMemo(() => journeyFacts(j), [j]);
}
