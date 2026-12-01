import type { Trip } from "./schema";
import { tripStatus } from "./export";
import { tripEndDate } from "./route";

export function latestTrip(trips: Trip[]) {
  return [...trips].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
}

/**
 * Where a trip is in its life (My Trips tabs). Derived, never stored:
 *  - completed: the last night has passed
 *  - upcoming: ongoing, starting within 45 days, or something is already booked
 *  - planning: everything else (drafts, trips far ahead with nothing booked)
 */
export type TripPhase = "upcoming" | "planning" | "completed";
export function tripPhase(t: Trip, today = new Date().toISOString().slice(0, 10)): TripPhase {
  const st = tripStatus(t, today);
  if (st === "completed") return "completed";
  if (st === "ongoing") return "upcoming";
  if (st === "draft") return "planning";
  const soon = daysUntil(t.startDate, today) <= 45;
  const booked = t.bookings.some((b) => b.status !== "cancelled") || t.stays.some((s) => s.bookingStatus === "booked");
  return soon || booked ? "upcoming" : "planning";
}

export const daysUntil = (iso: string, today = new Date().toISOString().slice(0, 10)) =>
  Math.round((Date.parse(iso + "T12:00:00Z") - Date.parse(today + "T12:00:00Z")) / 86_400_000);

/** The next trip to look forward to: ongoing first, then the soonest upcoming one. */
export function nextTrip(trips: Trip[], today = new Date().toISOString().slice(0, 10)) {
  const ongoing = trips.find((t) => tripStatus(t, today) === "ongoing");
  if (ongoing) return ongoing;
  return [...trips].filter((t) => tripStatus(t, today) === "upcoming").sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ?? null;
}

/** Day number (1-based) of `today` inside the trip, or null when not travelling. */
export function tripDayNumber(t: Trip, today = new Date().toISOString().slice(0, 10)) {
  if (!t.stops.length || today < t.startDate || today > tripEndDate(t)) return null;
  return daysUntil(today, t.startDate) * -1 + 1;
}
