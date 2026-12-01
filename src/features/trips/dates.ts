import type { Trip } from "./schema";

const shift = (iso: string, days: number) => {
  if (!iso) return iso;
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);

/**
 * When the whole trip moves, the user's own *plans* (day plans, saved – not booked – stays and train details
 * without a booking reference) can move with it. Booked items are left untouched: those need the user's action.
 */
export function planShift(trip: Trip, days: number) {
  const trainDetails = trip.trainDetails.map((d) => (d.bookingRef || d.reservation === "booked" ? d : { ...d, date: shift(d.date, days) }));
  const stays = trip.stays.map((s) => (s.bookingStatus === "booked" ? s : { ...s, checkIn: shift(s.checkIn, days), checkOut: shift(s.checkOut, days) }));
  const activities = trip.activities.map((a) => ({ ...a, date: shift(a.date, days) }));
  const moved =
    trainDetails.filter((d, i) => d !== trip.trainDetails[i]).length +
    stays.filter((s, i) => s !== trip.stays[i] && (s.checkIn || s.checkOut)).length +
    activities.filter((a) => a.date).length;
  const booked = trip.trainDetails.filter((d) => d.bookingRef || d.reservation === "booked").length + trip.stays.filter((s) => s.bookingStatus === "booked").length + trip.bookings.filter((b) => b.date).length;
  return { patch: { trainDetails, stays, activities }, moved, booked };
}

/** First arrival date per destination for a list of stops (origin excluded). */
function arrivals(startDate: string, stops: { destinationId: string; nights: number }[]) {
  const out = new Map<string, string>();
  let date = startDate;
  for (const s of stops) {
    if (!out.has(s.destinationId)) out.set(s.destinationId, date);
    date = shift(date, s.nights);
  }
  return out;
}

/**
 * When the route changes (order or nights), plans belong to their city: day plans and unbooked stays for a
 * place move by as many days as that place's arrival moved. Booked stays and places no longer in the route
 * are left alone – they're surfaced to the user instead (see trip health).
 */
export function realignToStops(trip: Trip, stops: Trip["stops"]): Pick<Trip, "activities" | "stays"> | null {
  const before = arrivals(trip.startDate, trip.stops);
  const after = arrivals(trip.startDate, stops);
  const delta = new Map<string, number>();
  for (const [id, d] of before) {
    const n = after.get(id);
    if (n && n !== d) delta.set(id, daysBetween(d, n));
  }
  if (!delta.size) return null;
  const activities = trip.activities.map((a) => (delta.has(a.destinationId) && a.date ? { ...a, date: shift(a.date, delta.get(a.destinationId)!) } : a));
  const stays = trip.stays.map((s) =>
    delta.has(s.destinationId) && s.bookingStatus !== "booked" ? { ...s, checkIn: shift(s.checkIn, delta.get(s.destinationId)!), checkOut: shift(s.checkOut, delta.get(s.destinationId)!) } : s,
  );
  return { activities, stays };
}
