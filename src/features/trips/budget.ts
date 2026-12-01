import { buildRoute } from "./route";
import type { Expense, Trip } from "./schema";

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Which stop of the route a date belongs to (the city you sleep in that night), or null outside the trip. */
export function placeForDate(trip: Trip, date: string): string | null {
  for (const p of buildRoute(trip).slice(1)) {
    if (p.nights > 0 && date >= p.arrival && date < addDays(p.arrival, p.nights)) return p.stopId;
  }
  return null;
}

/**
 * Costs per place and per day, derived from each expense's date – the user's own numbers, nothing estimated by us.
 * Only expenses in the trip currency are totalled (others are listed, not converted).
 */
export function budgetBreakdown(trip: Trip) {
  const route = buildRoute(trip).slice(1).filter((p) => p.nights > 0);
  const main = trip.expenses.filter((e) => e.currency === trip.currency);
  const byStop = new Map<string, Expense[]>();
  const outside: Expense[] = [];
  for (const e of main) {
    const stopId = placeForDate(trip, e.date);
    if (stopId) byStop.set(stopId, [...(byStop.get(stopId) ?? []), e]);
    else outside.push(e);
  }
  const sum = (xs: Expense[]) => xs.reduce((a, e) => a + e.amount, 0);
  const places = route.map((p) => {
    const xs = byStop.get(p.stopId!) ?? [];
    return { stopId: p.stopId!, destination: p.destination, nights: p.nights, total: sum(xs), perNight: p.nights ? sum(xs) / p.nights : 0, count: xs.length };
  });
  const nights = trip.stops.reduce((a, s) => a + s.nights, 0);
  const total = sum(main);
  return { places, outside: sum(outside), outsideCount: outside.length, total, perDay: nights ? total / (nights + 1) : 0, days: nights + 1 };
}
