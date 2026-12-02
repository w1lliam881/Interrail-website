"use client";

import { useMemo } from "react";
import { destinationById } from "@/features/destinations/data";
import type { Journey } from "@/features/journeys/journeys";
import { evaluate } from "@/features/route/metrics";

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
  };
}

export function useJourneyFacts(j: Journey) {
  return useMemo(() => journeyFacts(j), [j]);
}
