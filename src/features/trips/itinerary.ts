import type { Destination } from "@/features/destinations/data";
import type { RoutePoint } from "./route";

export type DayEntry =
  | { kind: "depart"; city: Destination } // leaving the origin
  | { kind: "arrive"; from: Destination; city: Destination; passThrough: boolean }
  | { kind: "stay"; city: Destination; dayNumber: number }
  | { kind: "end"; city: Destination };

export type Day = { date: string; entries: DayEntry[]; stopIndex: number };

function addDays(iso: string, n: number) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * Derives a day-by-day plan purely from the route (origin + stops with nights).
 * No times or connections are invented: a travel day only says where you go from and to.
 */
export function buildDays(route: RoutePoint[]): Day[] {
  if (route.length < 2) return [];
  const byDate = new Map<string, Day>();
  const day = (date: string, stopIndex: number) => {
    let d = byDate.get(date);
    if (!d) byDate.set(date, (d = { date, entries: [], stopIndex }));
    return d;
  };
  day(route[0].arrival, 0).entries.push({ kind: "depart", city: route[0].destination });
  for (let i = 1; i < route.length; i++) {
    const p = route[i];
    const d = day(p.arrival, i);
    d.stopIndex = i;
    d.entries.push({ kind: "arrive", from: route[i - 1].destination, city: p.destination, passThrough: p.nights === 0 });
    for (let n = 1; n < p.nights; n++) day(addDays(p.arrival, n), i).entries.push({ kind: "stay", city: p.destination, dayNumber: n + 1 });
  }
  const last = route[route.length - 1];
  day(addDays(last.arrival, last.nights), route.length - 1).entries.push({ kind: "end", city: last.destination });
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}
