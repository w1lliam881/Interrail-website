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
import { passById } from "@/features/pass/catalog";
import { maxStopsForPass } from "@/features/trips/journey";
import { edges } from "@/features/rail/network";
import { photos } from "@/features/destinations/photos";
import { effectiveCountries, inSelection, regionById, travelRegions, type GeoSelection } from "@/features/geo/regions";

export type Pace = "slow" | "balanced" | "fast";
export type Priority = "lessTravel" | "morePlaces" | "fewerPlaces" | "nature" | "cities" | "budget";

export type PlanPrefs = {
  originId: string;
  nights: number;
  pace: Pace;
  interests: Tag[];
  countries: string[]; // individually chosen countries (ISO codes); empty + no regions = anywhere
  regions?: string[]; // travel regions (see features/geo/regions)
  /** Also allow places just across the border of the selection (never silently – they are labelled). */
  allowNearby?: boolean;
  must: string[];
  avoid: string[];
  priorities: Priority[];
  /** The plan includes the journey home to the origin (default true). */
  roundTrip?: boolean;
  /** Interrail pass id (see features/pass/catalog) – limits the number of travel days. */
  passId?: string;
  /** One-way trips can end in a chosen city (it becomes the last stop). */
  endId?: string;
  /** Prefer smaller towns over big cities. */
  smallTowns?: boolean;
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

const degree = new Map<string, number>();
for (const e of edges) for (const id of [e.a, e.b]) degree.set(id, (degree.get(id) ?? 0) + 1);
const SCENIC: Tag[] = ["scenic", "mountains", "nature", "coast"];

/** How attractive a place is for these preferences – interests first, then quality and rail connectivity. */
function value(d: Destination, p: PlanPrefs, w: Weights) {
  const match = d.tags.filter((t) => p.interests.includes(t)).length;
  const pop = d.population ? Math.min(1, Math.log10(d.population) / 7) : 0.3;
  let v = 1 + match * w.interest + pop * w.popularity;
  if (d.tags.some((t) => t === "nature" || t === "mountains" || t === "scenic")) v += w.nature;
  if (d.tags.includes("city")) v += w.cities;
  const deg = degree.get(d.id) ?? 0;
  v += deg === 0 ? -1.2 : Math.min(deg, 6) * 0.08; // well-connected places make better stops
  if (photos[d.id]) v += 0.15;
  if (p.smallTowns && d.population) v += d.population < 120_000 ? 0.9 : d.population > 800_000 ? -0.5 : 0;
  return v;
}

export type SuggestionKind = "bestFit" | "scenic" | "varied" | "slow" | "morePlaces" | "region";

export type Suggestion = {
  id: string;
  kind: SuggestionKind;
  /** For geographically diverse suggestions (no countries chosen): the region this alternative explores. */
  regionId?: string;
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
  /** Chosen countries that this alternative does not reach (e.g. too few nights). */
  missingCountries?: string[];
  /** Stops outside the selection (only when the user allowed nearby places). */
  outside?: number;
  scenicStops?: number;
  /** [reached, chosen] countries of the selection. */
  coverage?: [number, number];
  /** Calendar days with at least one train (Interrail travel days), including the journey home. */
  travelDays: number;
  /** Travel days the chosen pass allows (Infinity without pass or for continuous passes). */
  passDays: number;
  /** The trip is longer than the pass is valid. */
  passTooShort: boolean;
  roundTrip: boolean;
};

const hasSelection = (p: PlanPrefs) => p.countries.length > 0 || (p.regions?.length ?? 0) > 0;
const sel = (p: PlanPrefs): GeoSelection => ({ countries: p.countries, regions: p.regions ?? [] });

/** The destinations a suggestion may use. Selected countries/regions are a hard limit unless the user opts in. */
export function candidatePool(p: PlanPrefs, regionId?: string): Destination[] {
  const s = regionId ? { countries: [], regions: [regionId] } : sel(p);
  const inside = destinations.filter((d) => inSelection(d, s));
  let pool = inside;
  if (!regionId && p.allowNearby && hasSelection(p)) {
    const near = destinations.filter((d) => !inSelection(d, s) && inside.some((x) => haversineKm(x, d) < 180));
    pool = [...inside, ...near];
  }
  return pool.filter((d) => d.id !== p.originId && !p.avoid.includes(d.id) && !d.custom);
}

const factor: Record<SuggestionKind, number> = { bestFit: 1, region: 1, scenic: 1, varied: 0.9, slow: 1.45, morePlaces: 0.72 };

/** Extra km if d is added to an open path (anywhere – the start is not tied to the home station). */
function openInsert(route: Destination[], d: Destination) {
  if (!route.length) return { cost: 0, at: 0 };
  let best = { cost: haversineKm(d, route[0]), at: 0 };
  const end = haversineKm(route[route.length - 1], d);
  if (end < best.cost) best = { cost: end, at: route.length };
  for (let i = 1; i < route.length; i++) {
    const c = haversineKm(route[i - 1], d) + haversineKm(d, route[i]) - haversineKm(route[i - 1], route[i]);
    if (c < best.cost) best = { cost: c, at: i };
  }
  return best;
}

export function buildSuggestion(p: PlanPrefs, kind: SuggestionKind, regionId?: string): Suggestion | null {
  const origin = destinationById[p.originId];
  if (!origin) return null;
  const w = weightsFor(p);
  const per = nightsPerStop(p) * factor[kind];
  const must = p.must.filter((id) => destinationById[id] && id !== p.originId);
  const endId = p.endId && destinationById[p.endId] && p.endId !== p.originId ? p.endId : undefined;
  const roundTrip = p.roundTrip !== false && !endId;
  const pass = p.passId ? passById[p.passId] : null;
  // ≤ 10 stops keeps the exact (Held–Karp) ordering – larger routes backtrack more often. A flexi pass caps the
  // number of places: every place adds a travel day, and the way home needs one too.
  const byPass = maxStopsForPass(pass, roundTrip);
  const target = Math.max(must.length, Math.min(10, byPass, Math.max(1, Math.round(p.nights / per)))) - (endId ? 1 : 0);
  const pool = candidatePool(p, regionId).filter((d) => !must.includes(d.id) && d.id !== endId);
  const s = regionId ? { countries: [], regions: [regionId] } : sel(p);
  const inside = (d: Destination) => inSelection(d, s);
  const route: Destination[] = must.map((id) => destinationById[id]);

  const score = (d: Destination) => {
    let v = value(d, p, w);
    if (kind === "scenic") v += d.tags.filter((t) => SCENIC.includes(t)).length * 0.9 - (d.tags.includes("city") ? 0.4 : 0);
    if (kind === "varied" && !route.some((x) => x.cc === d.cc)) v += 1.4;
    if (kind === "region" && !route.some((x) => x.cc === d.cc)) v += 0.6;
    if (!inside(d)) v -= route.filter((x) => !inside(x)).length >= Math.max(1, Math.floor(target / 3)) ? 99 : 1.6; // nearby extras: few, and only when clearly worth it
    return v;
  };
  // Short trips shouldn't start on the other side of the continent; long trips can go anywhere.
  const reach = (d: Destination) => (haversineKm(origin, d) / 900) * Math.max(0.15, 1.2 - p.nights / 14);
  const take = (d: Destination) => {
    pool.splice(pool.indexOf(d), 1);
    route.splice(openInsert(route, d).at, 0, d);
  };

  // Chosen countries are priorities: seed each with its best place (for this kind) while there is room –
  // individually picked countries first, then the countries regions brought in, best first.
  if (!regionId && hasSelection(p)) {
    const best = (cc: string) => pool.filter((d) => d.cc === cc && inside(d)).sort((a, b) => score(b) - score(a))[0];
    const regionCcs = effectiveCountries(sel(p)).filter((cc) => !p.countries.includes(cc));
    regionCcs.sort((a, b) => (best(b) ? score(best(b)) : -9) - (best(a) ? score(best(a)) : -9));
    // "Best fit" stays compact (at most half its stops seed new countries); "most varied" and "most places"
    // try to reach every chosen country.
    const room = kind === "varied" || kind === "morePlaces" ? target : kind === "slow" ? Math.max(1, target - 1) : Math.max(1, Math.ceil(target / 2));
    // "Most scenic" follows the landscape: it only guarantees countries you picked one by one.
    for (const cc of kind === "scenic" ? p.countries : [...p.countries, ...regionCcs]) {
      if (route.length >= room) break;
      if (route.some((d) => d.cc === cc)) continue;
      const b = best(cc);
      if (b) take(b);
    }
  }
  if (!route.length && pool.length) take(pool.reduce((a, b) => (score(b) - reach(b) > score(a) - reach(a) ? b : a)));

  const scale = kind === "varied" ? 320 : kind === "scenic" ? 170 : 230; // km that "cost" one point of value
  const detour = kind === "slow" ? w.detour * 1.3 : w.detour;
  while (route.length < Math.max(0, target) && pool.length) {
    let best: Destination | null = null, bs = -Infinity;
    for (const d of pool) {
      const v = score(d) - (openInsert(route, d).cost / scale) * detour;
      if (v > bs) (bs = v), (best = d);
    }
    if (!best) break;
    take(best);
  }
  if (!route.length && !endId) return null;

  // Order with the rail provider from the home station, then share the nights out (cities get a little more).
  const ids = route.map((d) => d.id);
  const order = optimiseOrder(p.originId, ids, p.priorities.includes("lessTravel") ? "fastest" : p.pace === "slow" || kind === "slow" ? "relaxed" : "balanced", roundTrip, endId);
  const stops = distributeNights([...order.map((i) => ids[i]), ...(endId ? [endId] : [])], p.nights);

  const metrics = evaluate([p.originId, ...stops.map((x) => x.destinationId), ...(roundTrip ? [p.originId] : [])]);
  const f = facts(p, stops, metrics);
  f.passDays = pass && pass.kind === "flexi" ? pass.travelDays! : Infinity;
  f.passTooShort = !!pass && p.nights + 1 > pass.windowDays;
  if (!regionId && hasSelection(p)) {
    const inPool = new Set(candidatePool({ ...p, allowNearby: false }).map((d) => d.cc));
    const want = effectiveCountries(sel(p)).filter((cc) => inPool.has(cc));
    f.missingCountries = want.filter((cc) => !stops.some((x) => destinationById[x.destinationId]?.cc === cc));
    f.coverage = [want.length - f.missingCountries.length, want.length];
    f.outside = stops.filter((x) => !inside(destinationById[x.destinationId])).length;
  }
  return { id: regionId ? `region-${regionId}` : kind, kind, regionId, stops, metrics, facts: f };
}

/** Shares the trip's nights over places in order (cities get a little more), at least one night each. */
export function distributeNights(ids: string[], total: number): { destinationId: string; nights: number }[] {
  const ordered = ids.map((id) => destinationById[id]).filter(Boolean);
  const weight = ordered.map((d) => (d.tags.includes("city") ? 1.3 : 1));
  const sum = weight.reduce((a, b) => a + b, 0);
  let left = total;
  const stops = ordered.map((d, i) => {
    const n = i === ordered.length - 1 ? Math.max(1, left) : Math.max(1, Math.round((total * weight[i]) / sum));
    left -= n;
    return { destinationId: d.id, nights: Math.min(30, n) };
  });
  for (let i = stops.length - 1; left < 0 && i >= 0; i--) {
    const take = Math.min(stops[i].nights - 1, -left);
    stops[i].nights -= take;
    left += take;
  }
  return stops;
}

/** Which chosen place to leave out to save the most travel – suggestions only, never applied automatically. */
export function dropCandidates(originId: string, ids: string[], roundTrip: boolean, n = 2): string[] {
  const order = optimiseOrder(originId, ids, "balanced", roundTrip).map((i) => ids[i]);
  const cost = (list: string[]) => evaluate([originId, ...list, ...(roundTrip ? [originId] : [])]).total[1];
  const base = cost(order);
  return order
    .map((id) => ({ id, saves: base - cost(order.filter((x) => x !== id)) }))
    .sort((a, b) => b.saves - a.saves)
    .slice(0, n)
    .map((x) => x.id);
}

export function facts(p: Pick<PlanPrefs, "originId" | "interests" | "must" | "roundTrip">, stops: { destinationId: string; nights: number }[], metrics: RouteMetrics): SuggestionFacts {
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
    scenicStops: stops.filter((s) => destinationById[s.destinationId]?.tags.some((t) => SCENIC.includes(t))).length,
    // Each place starts a new calendar day of travel (0-night stops share the day); the way home adds one.
    travelDays: stops.filter((s, i) => i === 0 || stops[i - 1].nights > 0).length + (p.roundTrip !== false && stops.length ? 1 : 0),
    passDays: Infinity,
    passTooShort: false,
    roundTrip: p.roundTrip !== false,
  };
}

const key = (s: Suggestion) => s.stops.map((x) => x.destinationId).sort().join();
const overlap = (a: Suggestion, b: Suggestion) => {
  const A = new Set(a.stops.map((x) => x.destinationId));
  const shared = b.stops.filter((x) => A.has(x.destinationId)).length;
  return shared / (A.size + b.stops.length - shared); // Jaccard
};

/** Broad parts of Europe; suggestions without a selection come from different ones. */
const MACRO: Record<string, string> = {
  scandinavia: "north", british: "north", western: "west", iberia: "west",
  mediterranean: "south", riviera: "south", adriatic: "south", balkans: "east", eastern: "east", central: "centre", alps: "centre",
};

/** Regions ranked for these preferences: interest fit, place quality and – for short trips – distance from home. */
export function rankRegions(p: PlanPrefs) {
  const origin = destinationById[p.originId];
  const w = weightsFor(p);
  return travelRegions
    .map((r) => {
      const pool = candidatePool(p, r.id);
      if (pool.length < 3) return { id: r.id, score: -Infinity };
      const top = pool.map((d) => value(d, p, w)).sort((a, b) => b - a).slice(0, 5);
      const avg = top.reduce((a, b) => a + b, 0) / top.length;
      const cx = pool.reduce((a, d) => a + d.lat, 0) / pool.length, cy = pool.reduce((a, d) => a + d.lon, 0) / pool.length;
      const far = origin ? haversineKm(origin, { lat: cx, lon: cy }) / 1000 : 0;
      return { id: r.id, score: avg - far * Math.max(0.05, 0.9 - p.nights / 14) };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * 3–5 genuinely different alternatives. With a country/region selection: best fit, most scenic, most varied,
 * slow travel and most places – all inside the selection. Without one: the best fits in four different parts
 * of Europe, so the planner never defaults to the corridor nearest home. Never applied automatically.
 */
export function suggestRoutes(p: PlanPrefs): Suggestion[] {
  const out: Suggestion[] = [];
  const add = (s: Suggestion | null) => {
    if (!s || out.some((o) => key(o) === key(s) || overlap(o, s) > 0.85)) return;
    out.push(s);
  };
  if (hasSelection(p) || p.must.length) {
    for (const k of ["bestFit", "scenic", "varied", "slow", "morePlaces"] as const) add(buildSuggestion(p, k));
    return out.slice(0, 5);
  }
  // One region from each broad part of Europe, best first; a southern option is always among them for trips
  // of a week or more, so the planner never defaults to the corridor nearest home.
  const ranked = rankRegions(p).filter((r) => r.score > -Infinity);
  const perMacro = new Map<string, string>();
  for (const r of ranked) if (!perMacro.has(MACRO[r.id])) perMacro.set(MACRO[r.id], r.id);
  let picks = [...perMacro.values()].slice(0, 4);
  const south = perMacro.get("south");
  if (p.nights >= 7 && south && !picks.includes(south)) picks = [...picks.slice(0, 3), south];
  // Fill up from the rest of the ranking if two regions produced nearly the same trip.
  const queue = [...picks, ...ranked.map((r) => r.id).filter((id) => !picks.includes(id))];
  for (const id of queue) {
    if (out.length >= 4) break;
    const s = buildSuggestion(p, "region", id);
    if (s && !out.some((o) => overlap(o, s) > 0.3)) out.push(s);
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


/**
 * The best place to add to an existing route: a well-connected place near the route that matches the trip's
 * interests, inserted where it costs the least detour. Used by "adjust the trip" – a suggestion only.
 */
export function bestAddition(originId: string, stopIds: string[], interests: Tag[], roundTrip: boolean): { id: string; at: number } | null {
  const p: PlanPrefs = { originId, nights: 7, pace: "balanced", interests, countries: [], must: [], avoid: [], priorities: [], roundTrip };
  const w = weightsFor(p);
  const path = [originId, ...stopIds, ...(roundTrip ? [originId] : [])].map((id) => destinationById[id]).filter(Boolean);
  let best: { id: string; at: number; score: number } | null = null;
  for (const d of destinations) {
    if (d.custom || d.id === originId || stopIds.includes(d.id)) continue;
    for (let i = 1; i < path.length + (roundTrip ? 0 : 1); i++) {
      const a = path[i - 1], b = path[i];
      const detour = b ? haversineKm(a, d) + haversineKm(d, b) - haversineKm(a, b) : haversineKm(a, d);
      const score = value(d, p, w) - detour / 200;
      if (!best || score > best.score) best = { id: d.id, at: i - 1, score };
    }
  }
  return best && { id: best.id, at: best.at };
}
