import { getLeg, meanMinutes } from "@/features/route/rail-provider";
import type { Homeward, Stop, Trip } from "./schema";

/**
 * The journey home as its own part of the trip.
 *
 * The homeward stops are ordinary trip stops (so dates, timeline, map, budget and travel days all include them
 * automatically) whose ids are listed in `planning.homeward.stopIds` and which always sit last in `trip.stops`.
 * Options are built only from the curated rail network (typical times, labelled indicative) – never invented.
 */
export type HomewardKind = "fastest" | "balanced" | "split";
export type HomeDay = { from: string; to: string; minutes: [number, number]; transfers: number; night: boolean; estimated: boolean };
export type HomeOption = {
  kind: HomewardKind;
  stops: { destinationId: string; nights: number }[];
  days: HomeDay[];
  minutes: [number, number];
  transfers: number;
  travelDays: number;
  overnights: number;
  /** Longest train day (typical, minutes). */
  longest: number;
  overMax: boolean;
  estimated: boolean;
};
export type HomewardPlan = {
  from: string;
  to: string;
  options: HomeOption[];
  /** null = no option keeps every day under the limit – the UI must say so instead of recommending one. */
  recommended: HomewardKind | null;
  /** The whole way home is in the curated network (otherwise only a rough geographic estimate exists). */
  reliable: boolean;
  /** Shortest possible longest day if the journey is split at every possible place (minutes). */
  bestLongest: number;
};
export type HomewardSettings = Pick<Homeward, "maxHours" | "multiDay" | "stopovers">;

function option(kind: HomewardKind, nodes: string[], cuts: number[], maxMin: number): HomeOption {
  const idx = [0, ...cuts, nodes.length - 1];
  const days: HomeDay[] = [];
  for (let i = 1; i < idx.length; i++) {
    const l = getLeg(nodes[idx[i - 1]], nodes[idx[i]]);
    days.push({ from: l.from, to: l.to, minutes: l.minutes, transfers: l.transfers, night: l.night, estimated: l.kind === "rough" });
  }
  const longest = Math.max(...days.map((d) => (d.minutes[0] + d.minutes[1]) / 2));
  return {
    kind,
    stops: cuts.map((c) => ({ destinationId: nodes[c], nights: 1 })),
    days,
    minutes: [days.reduce((a, d) => a + d.minutes[0], 0), days.reduce((a, d) => a + d.minutes[1], 0)],
    transfers: days.reduce((a, d) => a + d.transfers, 0),
    travelDays: days.length,
    overnights: cuts.length,
    longest,
    overMax: longest > maxMin,
    estimated: days.some((d) => d.estimated),
  };
}

/** Splits the path into k train days so that the longest day is as short as possible. */
function partition(nodes: string[], k: number): number[] {
  const n = nodes.length;
  const cost = (i: number, j: number) => meanMinutes(getLeg(nodes[i], nodes[j]));
  // best[d][j] = minimal longest day reaching node j in d days; from[d][j] = previous cut
  const best: number[][] = Array.from({ length: k + 1 }, () => Array(n).fill(Infinity));
  const from: number[][] = Array.from({ length: k + 1 }, () => Array(n).fill(-1));
  best[0][0] = 0;
  for (let d = 1; d <= k; d++)
    for (let j = 1; j < n; j++)
      for (let i = 0; i < j; i++) {
        if (best[d - 1][i] === Infinity) continue;
        const v = Math.max(best[d - 1][i], cost(i, j));
        if (v < best[d][j]) (best[d][j] = v), (from[d][j] = i);
      }
  const cuts: number[] = [];
  for (let d = k, j = n - 1; d > 1; d--) {
    j = from[d][j];
    cuts.unshift(j);
  }
  return cuts;
}

export function homewardPlan(from: string, to: string, s: HomewardSettings): HomewardPlan {
  const maxMin = s.maxHours * 60;
  const direct = getLeg(from, to);
  const nodes = [from, ...direct.through, to];
  const fastest = option("fastest", nodes, [], maxMin);
  const options: HomeOption[] = [fastest];
  const canSplit = s.stopovers && s.multiDay && nodes.length > 2;
  let bestLongest = fastest.longest;
  if (canSplit) {
    const maxDays = nodes.length - 1;
    bestLongest = option("split", nodes, partition(nodes, maxDays), maxMin).longest;
    // Balanced: as few days as possible with every day under the limit (or as close as the network allows).
    let k = 2;
    while (k < maxDays && option("balanced", nodes, partition(nodes, k), maxMin).overMax) k++;
    const balanced = option("balanced", nodes, partition(nodes, k), maxMin);
    if (fastest.overMax) options.push(balanced);
    // Split: one more (shorter) day than the balanced option.
    const kSplit = fastest.overMax ? k + 1 : 2;
    if (kSplit <= maxDays) options.push(option("split", nodes, partition(nodes, kSplit), maxMin));
  }
  const ok = options.filter((o) => !o.overMax && !o.estimated);
  const recommended = ok.length ? ok.sort((a, b) => a.travelDays - b.travelDays || a.longest - b.longest)[0].kind : null;
  return { from, to, options, recommended, reliable: direct.kind === "network", bestLongest };
}

export const homewardKey = (from: string, to: string, h: Pick<Homeward, "maxHours" | "multiDay" | "stopovers" | "choice">) =>
  [from, to, h.maxHours, h.multiDay ? 1 : 0, h.stopovers ? 1 : 0, h.choice].join("|");

/** Splits a trip's stops into the main route and the journey home. */
export function splitStops(trip: Pick<Trip, "stops" | "planning">) {
  const ids = new Set(trip.planning?.homeward?.stopIds ?? []);
  return { main: trip.stops.filter((s) => !ids.has(s.id)), home: trip.stops.filter((s) => ids.has(s.id)), ids };
}

/** Where the journey home starts: the last place of the main route. */
export function homewardFrom(trip: Pick<Trip, "stops" | "planning" | "originId">) {
  const { main } = splitStops(trip);
  const last = main[main.length - 1]?.destinationId;
  return trip.planning?.roundTrip !== false && last && last !== trip.originId ? last : null;
}

/**
 * Keeps the journey home consistent with the rest of the trip – the single place for this rule.
 * Homeward stops always come last; they are recomputed when the last city or the settings change
 * (unless the user chose their own stops), and dropped for one-way trips.
 */
export function syncHomeward(trip: Trip, makeId: () => string): Pick<Trip, "stops" | "planning"> {
  const h = trip.planning.homeward;
  const { main, home } = splitStops(trip);
  const from = homewardFrom(trip);
  if (!from) {
    return { stops: main, planning: { ...trip.planning, homeward: { ...h, stopIds: [], key: "" } } };
  }
  let choice = h.choice;
  // The main route now ends somewhere else: the old way home no longer applies.
  if (choice === "custom" && h.key && h.key.split("|")[0] !== from) choice = "auto";
  const key = homewardKey(from, trip.originId, { ...h, choice });
  let next: Stop[] = home;
  if (choice !== "custom" && key !== h.key) {
    const plan = homewardPlan(from, trip.originId, h);
    // No option keeps every day under the limit: keep the shortest days available (the UI says it isn't a recommendation).
    const fallback = [...plan.options].sort((x, y) => x.longest - y.longest)[0].kind;
    const kind = choice === "auto" ? plan.recommended ?? fallback : choice;
    const opt = plan.options.find((o) => o.kind === kind) ?? plan.options[0];
    const pool = [...home];
    next = opt.stops.map((s) => {
      const i = pool.findIndex((x) => x.destinationId === s.destinationId);
      const kept = i >= 0 ? pool.splice(i, 1)[0] : null;
      return kept ? { ...kept, nights: s.nights } : { id: makeId(), destinationId: s.destinationId, nights: s.nights, note: "" };
    });
  }
  return { stops: [...main, ...next], planning: { ...trip.planning, homeward: { ...h, choice, stopIds: next.map((s) => s.id), key } } };
}

/** The homeward plan for a trip with its current settings, and the journey home as it is now (null for one-way trips). */
export function tripHomeward(trip: Trip) {
  const from = homewardFrom(trip);
  if (!from) return null;
  const h = trip.planning.homeward;
  const plan = homewardPlan(from, trip.originId, h);
  const { home } = splitStops(trip);
  const ids = [from, ...home.map((s) => s.destinationId), trip.originId];
  // Train days as they are now: a stop with nights ends the day, a stop without nights is a break on the same day.
  const days: HomeDay[] = [];
  let day: HomeDay | null = null;
  for (let i = 1; i < ids.length; i++) {
    const l = getLeg(ids[i - 1], ids[i]);
    const prev: HomeDay | null = day as HomeDay | null;
    day = prev
      ? { ...prev, to: l.to, minutes: [prev.minutes[0] + l.minutes[0], prev.minutes[1] + l.minutes[1]], transfers: prev.transfers + l.transfers + 1, night: false, estimated: prev.estimated || l.kind === "rough" }
      : { from: l.from, to: l.to, minutes: l.minutes, transfers: l.transfers, night: l.night, estimated: l.kind === "rough" };
    if (i === ids.length - 1 || home[i - 1].nights > 0) (days.push(day), (day = null));
  }
  const longest = Math.max(...days.map((d) => (d.minutes[0] + d.minutes[1]) / 2));
  const current = {
    days, longest, overMax: longest > h.maxHours * 60, estimated: days.some((d) => d.estimated),
    minutes: [days.reduce((a, d) => a + d.minutes[0], 0), days.reduce((a, d) => a + d.minutes[1], 0)] as [number, number],
    transfers: days.reduce((a, d) => a + d.transfers, 0), travelDays: days.length, overnights: home.reduce((a, s) => a + s.nights, 0),
  };
  return { plan, home, from, current };
}
