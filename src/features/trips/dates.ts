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
