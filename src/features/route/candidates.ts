/**
 * RouteCandidateGenerator + RouteScoringEngine + RouteExplanationEngine.
 * Suggests WHICH places to visit (not only their order) from the user's preferences, using a transparent,
 * local "best insertion" heuristic over geography and interests. Ordering then uses the rail provider
 * (indicative network times, geographic estimates where no data exists).
 * Nothing here claims verified train information.
 */
import { destinations, destinationById, type Destination, type Tag } from "@/features/destinations/data";
import { bearing, haversineKm } from "./distance";
import { evaluate, type RouteMetrics } from "./metrics";
import { optimiseOrder } from "./optimizer";

export type Pace = "slow" | "balanced" | "fast";
export type Priority = "lessTravel" | "morePlaces" | "fewerPlaces" | "nature" | "cities" | "budget";

export type PlanPrefs = {
  originId: string;
  nights: number;
  pace: Pace;
  interests: Tag[];
  countries: string[]; // ISO codes; empty = anywhere
  must: string[];
  avoid: string[];
  priorities: Priority[];
};

export type Weights = { interest: number; detour: number; popularity: number; nature: number; cities: number };

/** Configurable scoring weights; priorities shift them. */
export function weightsFor(p: PlanPrefs): Weights {
  const w: Weights = { interest: 1.2, detour: 1, popularity: 0.35, nature: 0, cities: 0 };
  if (p.priorities.includes("lessTravel")) w.detour = 1.8;
  if (p.priorities.includes("nature")) w.nature = 1;
  if (p.priorities.includes("cities")) w.cities = 1;
  return w;
}

const nightsPerStop = (p: PlanPrefs) => {
  const base = p.pace === "slow" ? 3.2 : p.pace === "fast" ? 1.6 : 2.3;
  if (p.priorities.includes("morePlaces")) return base * 0.8;
  if (p.priorities.includes("fewerPlaces")) return base * 1.35;
  return base;
};

function value(d: Destination, p: PlanPrefs, w: Weights) {
  const match = d.tags.filter((t) => p.interests.includes(t)).length;
  const pop = d.population ? Math.min(1, Math.log10(d.population) / 7) : 0.3;
  let v = 1 + match * w.interest + pop * w.popularity;
  if (d.tags.includes("nature") || d.tags.includes("mountains") || d.tags.includes("scenic")) v += w.nature;
  if (d.tags.includes("city")) v += w.cities;
  return v;
}

/** Extra straight-line km if `d` is inserted between a and b (or appended after a). */
const insertCost = (a: Destination, d: Destination, b?: Destination) =>
  b ? haversineKm(a, d) + haversineKm(d, b) - haversineKm(a, b) : haversineKm(a, d);

export type Suggestion = {
  id: string;
  kind: "recommended" | "morePlaces" | "slower";
  stops: { destinationId: string; nights: number }[];
  metrics: RouteMetrics;
  facts: SuggestionFacts;
};

export type SuggestionFacts = {
  places: number;
  countries: number;
  nights: number;
  straightKm: number;
  interestMatches: number; // places matching at least one interest
  directionChanges: number; // sharp reversals (> 120°) along the route – a geographic backtracking signal
  legsWithRailData: number;
  legsTotal: number;
  avgNights: number;
  mustIncluded: number;
};

export function buildSuggestion(p: PlanPrefs, kind: Suggestion["kind"]): Suggestion | null {
  const origin = destinationById[p.originId];
  if (!origin) return null;
  const w = weightsFor(p);
  const per = kind === "morePlaces" ? nightsPerStop(p) * 0.75 : kind === "slower" ? nightsPerStop(p) * 1.4 : nightsPerStop(p);
  const must = p.must.filter((id) => destinationById[id] && id !== p.originId);
  const target = Math.max(must.length, Math.min(12, Math.max(1, Math.round(p.nights / per))));
  const pool = destinations.filter(
    (d) => d.id !== p.originId && !p.avoid.includes(d.id) && !must.includes(d.id) && (!p.countries.length || p.countries.includes(d.cc)),
  );

  // Best insertion: musts first (cheapest position), then highest value minus detour cost.
  const route: Destination[] = [];
  const insert = (d: Destination) => {
    let best = route.length, bestCost = Infinity;
    for (let i = 0; i <= route.length; i++) {
      const a = i === 0 ? origin : route[i - 1];
      const c = insertCost(a, d, route[i]);
      if (c < bestCost) (bestCost = c), (best = i);
    }
    route.splice(best, 0, d);
    return bestCost;
  };
  must.forEach((id) => insert(destinationById[id]));
  const scale = 250; // km that "cost" one point of value
  while (route.length < target && pool.length) {
    let bi = -1, bs = -Infinity;
    pool.forEach((d, i) => {
      let c = Infinity;
      for (let k = 0; k <= route.length; k++) c = Math.min(c, insertCost(k === 0 ? origin : route[k - 1], d, route[k]));
      const s = value(d, p, w) - (c / scale) * w.detour;
      if (s > bs) (bs = s), (bi = i);
    });
    if (bi < 0) break;
    insert(pool.splice(bi, 1)[0]);
  }
  if (!route.length) return null;

  // Order with the rail provider, then share the nights out (cities get a little more time).
  const ids = route.map((d) => d.id);
  const order = optimiseOrder(p.originId, ids, p.priorities.includes("lessTravel") ? "fastest" : p.pace === "slow" ? "relaxed" : "balanced");
  const ordered = order.map((i) => destinationById[ids[i]]);
  const weight = ordered.map((d) => (d.tags.includes("city") ? 1.3 : 1));
  const sum = weight.reduce((a, b) => a + b, 0);
  let left = p.nights;
  const stops = ordered.map((d, i) => {
    const n = i === ordered.length - 1 ? Math.max(1, left) : Math.max(1, Math.round((p.nights * weight[i]) / sum));
    left -= n;
    return { destinationId: d.id, nights: Math.min(30, n) };
  });
  // Rebalance if rounding overshot.
  for (let i = stops.length - 1; left < 0 && i >= 0; i--) {
    const take = Math.min(stops[i].nights - 1, -left);
    stops[i].nights -= take;
    left += take;
  }

  const metrics = evaluate([p.originId, ...stops.map((s) => s.destinationId)]);
  return { id: kind, kind, stops, metrics, facts: facts(p, stops, metrics) };
}

export function facts(p: Pick<PlanPrefs, "originId" | "interests" | "must">, stops: { destinationId: string; nights: number }[], metrics: RouteMetrics): SuggestionFacts {
  const pts = [p.originId, ...stops.map((s) => s.destinationId)].map((id) => destinationById[id]).filter(Boolean);
  let km = 0, changes = 0;
  for (let i = 1; i < pts.length; i++) {
    km += haversineKm(pts[i - 1], pts[i]);
    if (i >= 2) {
      const d = Math.abs(bearing(pts[i - 2], pts[i - 1]) - bearing(pts[i - 1], pts[i]));
      if (Math.min(d, 360 - d) > 120) changes++;
    }
  }
  const nights = stops.reduce((a, s) => a + s.nights, 0);
  return {
    places: stops.length,
    countries: new Set(stops.map((s) => destinationById[s.destinationId]?.cc)).size,
    nights,
    straightKm: Math.round(km / 10) * 10,
    interestMatches: stops.filter((s) => destinationById[s.destinationId]?.tags.some((t) => p.interests.includes(t))).length,
    directionChanges: changes,
    legsWithRailData: metrics.legs.filter((l) => l.status !== "estimated").length,
    legsTotal: metrics.legs.length,
    avgNights: stops.length ? Math.round((nights / stops.length) * 10) / 10 : 0,
    mustIncluded: p.must.filter((id) => stops.some((s) => s.destinationId === id)).length,
  };
}

/** Up to three distinct suggestions. Never applied automatically. */
export function suggestRoutes(p: PlanPrefs): Suggestion[] {
  const out: Suggestion[] = [];
  for (const k of ["recommended", "morePlaces", "slower"] as const) {
    const s = buildSuggestion(p, k);
    if (s && !out.some((o) => o.stops.map((x) => x.destinationId).join() === s.stops.map((x) => x.destinationId).join())) out.push(s);
  }
  return out;
}

/** RouteValidationService – issues the user should know about (never auto-fixed). */
export function validateRoute(originId: string, stops: { destinationId: string; nights: number }[], startDate?: string) {
  const issues: ("duplicate" | "unknown" | "noNights" | "pastDate")[] = [];
  const ids = stops.map((s) => s.destinationId);
  if (new Set(ids).size !== ids.length) issues.push("duplicate");
  if (ids.some((id) => !destinationById[id]) || !destinationById[originId]) issues.push("unknown");
  if (stops.length && stops.every((s) => s.nights === 0)) issues.push("noNights");
  if (startDate && startDate < new Date().toISOString().slice(0, 10)) issues.push("pastDate");
  return issues;
}
