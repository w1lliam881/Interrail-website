/**
 * "Hidden Gems along my route": gems near a trip's stops or near the line between consecutive stops.
 * Straight-line distances (great-circle) – shown as approximate. Used by Explore and by trip recommendations.
 */
import { destinationById } from "@/features/destinations/data";
import { haversineKm } from "@/features/route/distance";
import type { Trip } from "@/features/trips/schema";
import { gems } from "@/features/demo/content/gems";
import type { Gem } from "@/features/demo/types";

type P = { lat: number; lon: number };

/** Distance (km) from p to segment a–b, using a local equirectangular projection (good enough at this scale). */
function distToSegmentKm(p: P, a: P, b: P) {
  const k = Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  const ax = a.lon * k, ay = a.lat, bx = b.lon * k, by = b.lat, px = p.lon * k, py = p.lat;
  const dx = bx - ax, dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
  return haversineKm(p, { lon: (ax + t * dx) / k, lat: ay + t * dy });
}

export type GemOnRoute = {
  gem: Gem;
  /** Straight-line km from the nearest stop or route line. */
  km: number;
  /** The trip stop (destination id) it is closest to. */
  nearDestinationId: string;
  /** "stop": near a place you stay at · "line": near the line between two stops (a detour). */
  where: "stop" | "line";
  /** Already planned in this trip. */
  inTrip: boolean;
  /** For "line" results: the two consecutive stops (destination ids) the detour sits between. */
  between?: [string, string];
};

export function gemsAlongTrip(trip: Trip, maxKm = 60, pool: Gem[] = gems): GemOnRoute[] {
  const pts = [trip.originId, ...trip.stops.map((s) => s.destinationId)].map((id) => destinationById[id]).filter(Boolean);
  if (!pts.length) return [];
  const planned = new Set(trip.activities.filter((a) => a.source === "gem").map((a) => a.refId));
  const out: GemOnRoute[] = [];
  for (const gem of pool) {
    let best: { km: number; near: string; where: "stop" | "line"; between?: [string, string] } = { km: Infinity, near: pts[0].id, where: "stop" };
    for (const d of pts) {
      const km = gem.destinationId === d.id ? 0 : haversineKm(gem, d);
      if (km < best.km) best = { km, near: d.id, where: "stop" };
    }
    for (let i = 1; i < pts.length; i++) {
      const km = distToSegmentKm(gem, pts[i - 1], pts[i]);
      if (km + 5 < best.km) {
        const near = haversineKm(gem, pts[i - 1]) < haversineKm(gem, pts[i]) ? pts[i - 1].id : pts[i].id;
        best = { km, near, where: "line", between: [pts[i - 1].id, pts[i].id] };
      }
    }
    if (best.km <= maxKm) out.push({ gem, km: Math.round(best.km), nearDestinationId: best.near, where: best.where, inTrip: planned.has(gem.id), ...(best.between ? { between: best.between } : {}) });
  }
  return out.sort((a, b) => a.km - b.km);
}
