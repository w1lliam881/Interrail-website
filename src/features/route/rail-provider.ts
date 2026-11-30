/**
 * RailDataProvider + DestinationGraph.
 * Today the only source is the curated network (indicative typical times). Pairs not connected in the
 * network fall back to a geographic estimate that is always flagged as such. A future provider
 * (e.g. processed open GTFS timetables) can return verified legs through the same Leg shape.
 */
import { edgeLine } from "@/features/rail/geometry";
import { destinationById } from "@/features/destinations/data";
import { sources, type DataStatus, type Source } from "@/features/data/status";
import { edges, type Confidence, type Reservation } from "@/features/rail/network";
import { haversineKm } from "./distance";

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
  /** indicative = curated network (not timetable-verified); estimated = geographic fallback. */
  status: DataStatus;
  source: Source;
  confidence: Confidence;
  /** Geometry [lon, lat]: along the generalised real rail network where known, else schematic via stations. */
  geometry: [number, number][];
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
    const geometry: [number, number][] = [];
    const pt = (id: string): [number, number] => [destinationById[id]?.lon ?? 0, destinationById[id]?.lat ?? 0];
    let cur = from;
    geometry.push(pt(from));
    for (const ed of es) {
      const forward = ed.a === cur;
      geometry.push(...edgeLine(ed, cur).coords.slice(1, -1));
      cur = forward ? ed.b : ed.a;
      geometry.push(pt(cur));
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
      status: "indicative",
      source: sources.curatedRail,
      geometry,
      confidence: es.some((x) => x.confidence === "low") ? "low" : "medium",
    };
  } else {
    const a = destinationById[from], b = destinationById[to];
    const km = a && b ? haversineKm(a, b) : 0;
    const m = Math.round(((km * 1.3) / 85) * 60 + 30);
    leg = { from, to, through: [], minutes: [m, Math.round(m * 1.4)], transfers: 1, viaNotes: [], reservation: "no", night: false, kind: "rough", status: "estimated", source: sources.geography, confidence: "low",
      geometry: a && b ? [[a.lon, a.lat], [b.lon, b.lat]] : [] };
  }
  cache.set(key, leg);
  return leg;
}


export const meanMinutes = (l: Leg) => (l.minutes[0] + l.minutes[1]) / 2;

/** Whether a destination has at least one connection in the curated network. */
export const inNetwork = (id: string) => adj.has(id);
