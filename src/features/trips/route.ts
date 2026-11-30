import { destinationById, type Destination } from "@/features/destinations/data";
import type { Trip } from "./schema";

export type RoutePoint = { destination: Destination; stopId: string | null; arrival: string; nights: number };

const R = 6371;
export function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function addDays(iso: string, days: number) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Origin + stops in order, with arrival dates derived from the start date and nights. */
export function buildRoute(trip: Trip): RoutePoint[] {
  const points: RoutePoint[] = [];
  const origin = destinationById[trip.originId];
  let date = trip.startDate;
  if (origin) points.push({ destination: origin, stopId: null, arrival: date, nights: 0 });
  for (const s of trip.stops) {
    const dest = destinationById[s.destinationId];
    if (!dest) continue;
    points.push({ destination: dest, stopId: s.id, arrival: date, nights: s.nights });
    date = addDays(date, s.nights);
  }
  return points;
}

export function tripEndDate(trip: Trip) {
  return addDays(trip.startDate, trip.stops.reduce((a, s) => a + s.nights, 0));
}

export function routeDistanceKm(points: RoutePoint[]) {
  let km = 0;
  for (let i = 1; i < points.length; i++) km += haversineKm(points[i - 1].destination, points[i].destination);
  return km;
}

/**
 * Line geometry between stations. Phase 2 uses straight station-to-station segments (densified so the
 * train moves smoothly) and the UI labels it as an approximate path. A RailProvider can later supply real track geometry.
 */
export function routeGeometry(points: { lat: number; lon: number }[], stepsPerSegment = 24): [number, number][] {
  const coords: [number, number][] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (i === 0) { coords.push([p.lon, p.lat]); continue; }
    const a = points[i - 1];
    for (let k = 1; k <= stepsPerSegment; k++) {
      const t = k / stepsPerSegment;
      coords.push([a.lon + (p.lon - a.lon) * t, a.lat + (p.lat - a.lat) * t]);
    }
  }
  return coords;
}
