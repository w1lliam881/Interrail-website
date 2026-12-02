import { buildRoute } from "./route";
import type { Activity, Stay, Trip } from "./schema";
import { evaluate } from "@/features/route/metrics";

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export type HealthKind = "stays" | "reservations" | "estimated" | "longDays" | "orphanPlans" | "orphanStays" | "stayDates";
export type HealthItem = { kind: HealthKind; count: number; tab: "route" | "days" | "bookings" };

export type TripHealth = {
  items: HealthItem[];
  /** Destinations with nights but no saved/booked stay. */
  missingStays: string[];
  /** Day plans that no longer fall on a day spent in their city. */
  orphanPlans: Activity[];
  /** Stays for places that are no longer in the route. */
  orphanStays: Stay[];
};

/**
 * What's still open in a trip, derived from the trip itself (one source of truth for the trip view and the trip list).
 * Nothing here is guessed: it compares the user's own data with the route.
 */
export function tripHealth(trip: Trip): TripHealth {
  const route = buildRoute(trip);
  const stops = route.slice(1);
  const metrics = evaluate(route.map((p) => p.destination.id));
  const windows = new Map<string, [string, string][]>();
  for (const p of stops) {
    const list = windows.get(p.destination.id) ?? [];
    list.push([p.arrival, addDays(p.arrival, Math.max(1, p.nights))]);
    windows.set(p.destination.id, list);
  }
  const inRoute = (id: string) => windows.has(id);
  const onCityDay = (a: Activity) => !a.date || (windows.get(a.destinationId) ?? []).some(([from, to]) => a.date >= from && a.date < to);

  const live = trip.stays.filter((s) => s.bookingStatus !== "cancelled");
  const missingStays = [...new Set(stops.filter((p) => p.nights > 0 && !live.some((s) => s.destinationId === p.destination.id)).map((p) => p.destination.id))];
  const orphanPlans = trip.activities.filter((a) => !inRoute(a.destinationId) || !onCityDay(a));
  const orphanStays = live.filter((s) => !inRoute(s.destinationId));
  const stayDates = live.filter((s) => {
    if (!inRoute(s.destinationId) || !s.checkIn) return false;
    return !(windows.get(s.destinationId) ?? []).some(([from, to]) => s.checkIn === from && (!s.checkOut || s.checkOut === to));
  }).length;
  const reservations = metrics.legs.filter((l) => {
    if (l.reservation !== "required") return false;
    const d = trip.trainDetails.find((x) => x.fromId === l.from && x.toId === l.to);
    return !(d && (d.reservation === "booked" || d.reservation === "not_needed" || d.bookingRef));
  }).length;
  const estimated = metrics.legs.filter((l) => l.status === "estimated").length;

  const items: HealthItem[] = [
    { kind: "stays" as const, count: missingStays.length, tab: "days" as const },
    { kind: "reservations" as const, count: reservations, tab: "route" as const },
    { kind: "orphanPlans" as const, count: orphanPlans.length, tab: "days" as const },
    { kind: "orphanStays" as const, count: orphanStays.length, tab: "days" as const },
    { kind: "stayDates" as const, count: stayDates, tab: "days" as const },
    { kind: "estimated" as const, count: estimated, tab: "route" as const },
    { kind: "longDays" as const, count: metrics.longDays, tab: "route" as const },
  ].filter((x) => x.count > 0);
  return { items, missingStays, orphanPlans, orphanStays };
}

export type ProgressStep = { id: "route" | "stays" | "trains" | "budget" | "plans"; done: boolean; value: number };

/**
 * How far the planning has come (0–1), from the trip's own data: a route, a bed for every night,
 * seat reservations settled, a budget target and something planned in each place.
 */
export function tripProgress(trip: Trip): { pct: number; steps: ProgressStep[] } {
  const route = buildRoute(trip).slice(1);
  const withNights = route.filter((p) => p.nights > 0);
  const h = tripHealth(trip);
  const stayShare = withNights.length ? 1 - h.missingStays.length / new Set(withNights.map((p) => p.destination.id)).size : 0;
  const metrics = evaluate([trip.originId, ...trip.stops.map((s) => s.destinationId)]);
  const required = metrics.legs.filter((l) => l.reservation === "required").length;
  const resOpen = h.items.find((x) => x.kind === "reservations")?.count ?? 0;
  const trainShare = required ? 1 - resOpen / required : trip.stops.length ? 1 : 0;
  const planned = new Set(trip.activities.map((a) => a.destinationId));
  const planShare = withNights.length ? withNights.filter((p) => planned.has(p.destination.id)).length / withNights.length : 0;
  const steps: ProgressStep[] = [
    { id: "route", done: trip.stops.length >= 2, value: Math.min(1, trip.stops.length / 2) },
    { id: "stays", done: stayShare >= 1, value: stayShare },
    { id: "trains", done: trainShare >= 1, value: trainShare },
    { id: "budget", done: trip.budget > 0, value: trip.budget > 0 ? 1 : 0 },
    { id: "plans", done: planShare >= 1, value: planShare },
  ];
  return { pct: steps.reduce((a, s) => a + s.value, 0) / steps.length, steps };
}
