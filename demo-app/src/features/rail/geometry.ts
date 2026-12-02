import data from "./geometry.json";
import type { Edge } from "./network";
import { destinationById } from "@/features/destinations/data";

type Pt = [number, number];
const lines = (data as unknown as { edges: Record<string, Pt[]> }).edges;

/**
 * The line an edge follows, oriented from `from`. Prefers the path on the real (generalised) rail network from
 * Natural Earth; falls back to the hand-placed schematic waypoints. Endpoints are the destinations themselves.
 */
export function edgeLine(e: Edge, from: string = e.a): { coords: Pt[]; onRail: boolean } {
  const forward = from === e.a;
  const real = lines[`${e.a}|${e.b}`];
  const a = destinationById[e.a], b = destinationById[e.b];
  const raw: Pt[] = real ?? (a && b ? [[a.lon, a.lat], ...(e.shape ?? []), [b.lon, b.lat]] : []);
  return { coords: forward ? raw : [...raw].reverse(), onRail: !!real };
}
