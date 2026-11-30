/**
 * Route engine (runs locally, no external services).
 *  1. Legs: shortest path in the curated rail network by typical travel time; if two places aren't
 *     connected in the network, a clearly flagged rough estimate is used instead.
 *  2. Evaluation: total travel time, longest travel day, changes, reservations, rough legs.
 *  3. Ordering: exact search (Held–Karp) for up to 10 stops, otherwise nearest-neighbour + 2-opt.
 * All results are estimates and must be labelled as such in the UI.
 */
import { destinationById } from "@/features/destinations/data";
import { haversineKm } from "@/features/trips/route";
import { edges, type Confidence, type Reservation } from "./network";

export type Leg = {
  from: string;
  to: string;
  minutes: [number, number];
  transfers: number;
  through: string[]; // destination ids passed through on the way
  viaNotes: string[];
  reservation: Reservation;
  night: boolean;
  kind: "network" | "rough";
  confidence: Confidence;
};

const CHANGE_BUFFER: [number, number] = [15, 40]; // time added when a path combines two network edges
const resRank: Record<Reservation, number> = { no: 0, recommended: 1, required: 2 };

const adj = new Map<string, { to: string; i: number }[]>();
edges.forEach((ed, i) => {
  for (const [x, y] of [[ed.a, ed.b], [ed.b, ed.a]]) {
    if (!adj.has(x)) adj.set(x, []);
    adj.get(x)!.push({ to: y, i });
  }
});

const weight = (i: number) => (edges[i].minutes[0] + edges[i].minutes[1]) / 2 + edges[i].transfers * 25;

function shortestPath(from: string, to: string): number[] | null {
  if (from === to) return [];
  const dist = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, { node: string; edge: number }>();
  const done = new Set<string>();
  while (true) {
    let u: string | null = null;
    let best = Infinity;
    for (const [n, d] of dist) if (!done.has(n) && d < best) (best = d), (u = n);
    if (u === null) return null;
    if (u === to) break;
    done.add(u);
    for (const { to: v, i } of adj.get(u) ?? []) {
      const nd = best + weight(i) + 30; // +30: each extra edge implies a change
      if (nd < (dist.get(v) ?? Infinity)) dist.set(v, nd), prev.set(v, { node: u, edge: i });
    }
  }
  const path: number[] = [];
  for (let n = to; n !== from; n = prev.get(n)!.node) path.unshift(prev.get(n)!.edge);
  return path;
}

const cache = new Map<string, Leg>();

export function getLeg(from: string, to: string): Leg {
  const key = `${from}>${to}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let leg: Leg;
  const path = shortestPath(from, to);
  if (path && path.length) {
    const es = path.map((i) => edges[i]);
    const changes = es.length - 1;
    const through: string[] = [];
    let cur = from;
    for (const ed of es) {
      cur = ed.a === cur ? ed.b : ed.a;
      if (cur !== to) through.push(cur);
    }
    leg = {
      from, to, through,
      minutes: [
        es.reduce((s, x) => s + x.minutes[0], 0) + changes * CHANGE_BUFFER[0],
        es.reduce((s, x) => s + x.minutes[1], 0) + changes * CHANGE_BUFFER[1],
      ],
      transfers: es.reduce((s, x) => s + x.transfers, 0) + changes,
      viaNotes: es.flatMap((x) => (x.via ? [x.via] : [])),
      reservation: es.reduce<Reservation>((r, x) => (resRank[x.reservation] > resRank[r] ? x.reservation : r), "no"),
      night: es.length === 1 && !!es[0].night,
      kind: "network",
      confidence: es.some((x) => x.confidence === "low") ? "low" : "medium",
    };
  } else {
    const a = destinationById[from], b = destinationById[to];
    const km = a && b ? haversineKm(a, b) : 0;
    const m = Math.round(((km * 1.3) / 85) * 60 + 30);
    leg = { from, to, through: [], minutes: [m, Math.round(m * 1.4)], transfers: 1, viaNotes: [], reservation: "no", night: false, kind: "rough", confidence: "low" };
  }
  cache.set(key, leg);
  return leg;
}

export type RouteMetrics = {
  legs: Leg[];
  total: [number, number];
  longest: Leg | null;
  longDays: number; // legs typically over 6 h that aren't night trains
  transfers: number;
  reservations: number;
  rough: number;
};

export const meanMinutes = (l: Leg) => (l.minutes[0] + l.minutes[1]) / 2;

export function evaluate(ids: string[]): RouteMetrics {
  const legs: Leg[] = [];
  for (let i = 1; i < ids.length; i++) legs.push(getLeg(ids[i - 1], ids[i]));
  return {
    legs,
    total: [legs.reduce((s, l) => s + l.minutes[0], 0), legs.reduce((s, l) => s + l.minutes[1], 0)],
    longest: legs.reduce<Leg | null>((m, l) => (!m || meanMinutes(l) > meanMinutes(m) ? l : m), null),
    longDays: legs.filter((l) => meanMinutes(l) > 360 && !l.night).length,
    transfers: legs.reduce((s, l) => s + l.transfers, 0),
    reservations: legs.filter((l) => l.reservation === "required").length,
    rough: legs.filter((l) => l.kind === "rough").length,
  };
}

export type Strategy = "balanced" | "fastest" | "relaxed";

function legCost(from: string, to: string, s: Strategy) {
  const l = getLeg(from, to);
  const m = meanMinutes(l) + l.transfers * 30 + (l.kind === "rough" ? 120 : 0);
  if (s === "fastest") return m;
  const limit = s === "relaxed" ? 300 : 360;
  const k = s === "relaxed" ? 2 : 0.75;
  return m + Math.max(0, m - limit) * k;
}

/** Best order of `stops` (ids) starting from `origin`, ending anywhere. Returns a permutation of stop indices. */
export function optimiseOrder(origin: string, stops: string[], s: Strategy): number[] {
  const n = stops.length;
  if (n <= 1) return stops.map((_, i) => i);
  const c = (a: number, b: number) => legCost(a < 0 ? origin : stops[a], stops[b], s);
  if (n <= 10) {
    const full = (1 << n) - 1;
    const dp = new Float64Array((1 << n) * n).fill(Infinity);
    const par = new Int8Array((1 << n) * n).fill(-1);
    for (let j = 0; j < n; j++) dp[(1 << j) * n + j] = c(-1, j);
    for (let mask = 1; mask <= full; mask++)
      for (let j = 0; j < n; j++) {
        const cur = dp[mask * n + j];
        if (!(mask & (1 << j)) || cur === Infinity) continue;
        for (let k = 0; k < n; k++) {
          if (mask & (1 << k)) continue;
          const nm = mask | (1 << k), v = cur + c(j, k);
          if (v < dp[nm * n + k]) (dp[nm * n + k] = v), (par[nm * n + k] = j);
        }
      }
    let last = 0;
    for (let j = 1; j < n; j++) if (dp[full * n + j] < dp[full * n + last]) last = j;
    const order: number[] = [];
    for (let mask = full, j = last; j !== -1; ) {
      order.unshift(j);
      const p = par[mask * n + j];
      mask &= ~(1 << j);
      j = p;
    }
    return order;
  }
  // Larger trips: nearest neighbour, then 2-opt improvement.
  const left = new Set(stops.map((_, i) => i));
  const order: number[] = [];
  let at = -1;
  while (left.size) {
    let best = -1, bv = Infinity;
    for (const k of left) { const v = c(at, k); if (v < bv) (bv = v), (best = k); }
    order.push(best); left.delete(best); at = best;
  }
  const total = (o: number[]) => o.reduce((s2, k, i) => s2 + c(i ? o[i - 1] : -1, k), 0);
  for (let improved = true; improved; ) {
    improved = false;
    for (let i = 0; i < n - 1; i++)
      for (let k = i + 1; k < n; k++) {
        const cand = [...order.slice(0, i), ...order.slice(i, k + 1).reverse(), ...order.slice(k + 1)];
        if (total(cand) + 1e-6 < total(order)) { order.splice(0, n, ...cand); improved = true; }
      }
  }
  return order;
}

export type Proposal = { strategy: Strategy | "current"; order: number[]; metrics: RouteMetrics };

/** The current order plus distinct optimised alternatives. Never applies anything by itself. */
export function proposals(origin: string, stops: string[]): Proposal[] {
  const ids = (o: number[]) => [origin, ...o.map((i) => stops[i])];
  const current = stops.map((_, i) => i);
  const out: Proposal[] = [{ strategy: "current", order: current, metrics: evaluate(ids(current)) }];
  for (const s of ["balanced", "fastest", "relaxed"] as Strategy[]) {
    const o = optimiseOrder(origin, stops, s);
    if (out.some((p) => p.order.join() === o.join())) continue;
    out.push({ strategy: s, order: o, metrics: evaluate(ids(o)) });
  }
  return out;
}
