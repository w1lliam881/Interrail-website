"use client";

/**
 * Travel Hub demo bookings – the only place that writes Hub bookings into a trip. Nothing is booked or paid:
 * a confirmed demo booking is a labelled record (demo: true) plus the matching stay / plan / train detail /
 * pass and an expense, so the trip workspace, budget and documents all show it consistently.
 */
import { buildRoute, tripEndDate } from "@/features/trips/route";
import { getTrip, tripActions } from "@/features/trips/store";
import { tripStatus } from "@/features/trips/export";
import type { Booking, Trip } from "@/features/trips/schema";
import { addItemToTrip } from "@/features/demo/add-to-trip";
import { demo } from "@/features/demo/store";
import { destinationById } from "@/features/destinations/data";
import type { Locale } from "@/i18n/provider";
import type { HubKind, StayType } from "./catalog";
import { getLeg, type Leg } from "@/features/rail/engine";

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export { addDays };
export const todayIso = () => new Date().toISOString().slice(0, 10);

/** Trips the visitor can still book things for (not completed), soonest first. */
export function bookableTrips(trips: Trip[]) {
  return trips.filter((t) => tripStatus(t) !== "completed").sort((a, b) => a.startDate.localeCompare(b.startDate));
}

/** The next upcoming or ongoing trip with at least one stop. */
export function nextTrip(trips: Trip[]) {
  return trips.filter((t) => t.stops.length && (tripStatus(t) === "upcoming" || tripStatus(t) === "ongoing")).sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ?? null;
}

/** The trip's stay window for a destination (first visit): arrival → departure. */
export function stayWindow(trip: Trip, destinationId: string): { checkIn: string; checkOut: string; nights: number } | null {
  const p = buildRoute(trip).slice(1).find((x) => x.destination.id === destinationId);
  if (!p) return null;
  const nights = Math.max(1, p.nights);
  return { checkIn: p.arrival, checkOut: addDays(p.arrival, nights), nights };
}

/** The date of the leg from → to in a trip (the day you arrive at `to`), when that leg exists. */
export function legDate(trip: Trip, fromId: string, toId: string) {
  const r = buildRoute(trip);
  for (let i = 1; i < r.length; i++) if (r[i - 1].destination.id === fromId && r[i].destination.id === toId) return r[i].arrival;
  return null;
}

export const tripHasDestination = (t: Trip, id: string) => t.originId === id || t.stops.some((s) => s.destinationId === id);

/** Default trip for an item: the requested one, else the first bookable trip that contains the destination. */
export function defaultTripFor(trips: Trip[], requested: string | null, destinationId: string | null) {
  const list = bookableTrips(trips);
  if (requested && list.some((t) => t.id === requested)) return requested;
  if (destinationId) {
    const hit = list.find((t) => t.stops.some((s) => s.destinationId === destinationId));
    if (hit) return hit.id;
  }
  return list[0]?.id ?? "";
}

const CODE_LETTER: Record<HubKind, string> = { stay: "H", activity: "A", train: "T", pass: "P" };
export function confirmationCode(kind: HubKind) {
  return `DEMO-${CODE_LETTER[kind]}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export type DemoBookingInput = {
  kind: HubKind;
  tripId: string;
  title: string;
  provider: string; // without "(demo)"
  refId: string;
  destinationId: string;
  date: string;
  endDate?: string;
  time?: string;
  guests: number;
  price: number; // in the trip's currency
  notes?: string;
  addDestination?: boolean;
  /** Extra detail per kind. */
  stay?: { type: StayType; checkIn: string; checkOut: string };
  train?: { fromId: string; toId: string; departs: string; arrives: string; operator: string; trainNumber: string };
  pass?: { type: string; validFrom: string };
};

const BOOKING_KIND = { stay: "accommodation", activity: "activity", train: "train", pass: "pass" } as const;
const EXPENSE_CAT = { stay: "accommodation", activity: "activities", train: "transport", pass: "transport" } as const;
const STAY_KIND: Record<StayType, "hotel" | "hostel" | "apartment" | "other"> = { hotel: "hotel", hostel: "hostel", apartment: "apartment", guesthouse: "other" };

/** Writes a confirmed DEMO booking into the trip. Returns the saved booking (with its demo confirmation code). */
export function confirmDemoBooking(input: DemoBookingInput, locale: Locale): Booking | null {
  const trip = getTrip(input.tripId);
  if (!trip) return null;
  const sv = locale === "sv";
  if (input.addDestination && input.destinationId && destinationById[input.destinationId] && !tripHasDestination(trip, input.destinationId)) {
    addItemToTrip(trip.id, { kind: "destination", id: input.destinationId }, locale, input.stay ? Math.max(1, nightsBetween(input.stay.checkIn, input.stay.checkOut)) : 2);
  }
  const reference = confirmationCode(input.kind);
  const currency = trip.currency;
  const booking = tripActions.saveBooking(trip.id, {
    kind: BOOKING_KIND[input.kind],
    title: input.title.slice(0, 200),
    date: input.date,
    endDate: input.endDate ?? "",
    time: input.time ?? "",
    reference,
    notes: (input.notes ?? "").slice(0, 1000),
    price: Math.max(0, Math.round(input.price)),
    currency,
    provider: `${input.provider} (demo)`.slice(0, 120),
    destinationId: input.destinationId,
    guests: input.guests,
    refId: input.refId.slice(0, 80),
    demo: true,
    status: "confirmed",
  });
  if (!booking) return null;
  const note = sv ? `Demobokning via Travel Hub · ${reference}` : `Demo booking via Travel Hub · ${reference}`;

  if (input.kind === "stay" && input.stay) {
    tripActions.saveStay(trip.id, {
      destinationId: input.destinationId, name: input.title.slice(0, 200), kind: STAY_KIND[input.stay.type], url: "",
      checkIn: input.stay.checkIn, checkOut: input.stay.checkOut, bookingStatus: "booked", notes: note,
    });
  }
  if (input.kind === "activity") {
    tripActions.saveActivity(trip.id, {
      destinationId: input.destinationId, date: input.date, time: /^\d\d:\d\d$/.test(input.time ?? "") ? input.time! : "",
      title: input.title.slice(0, 200), notes: note, url: "", source: "booking", refId: reference,
    });
  }
  if (input.kind === "train" && input.train) {
    const existing = getTrip(trip.id)?.trainDetails.find((d) => d.fromId === input.train!.fromId && d.toId === input.train!.toId);
    tripActions.saveTrainDetail(trip.id, {
      id: existing?.id, fromId: input.train.fromId, toId: input.train.toId, date: input.date,
      departs: input.train.departs, arrives: input.train.arrives, operator: input.train.operator.slice(0, 60),
      trainNumber: input.train.trainNumber.slice(0, 30), reservation: "booked", bookingRef: reference,
    });
  }
  if (input.kind === "pass" && input.pass) {
    tripActions.setPass(trip.id, { type: input.pass.type, validFrom: input.pass.validFrom, notes: note });
  }
  if (booking.price > 0) {
    tripActions.saveExpense(trip.id, {
      amount: booking.price, currency, category: EXPENSE_CAT[input.kind], date: input.date || trip.startDate,
      description: `${input.title} · ${reference}`.slice(0, 200), isEstimate: false,
    });
  }
  demo.notify({
    kind: "booking",
    title: { sv: "Demobokning bekräftad", en: "Demo booking confirmed" },
    body: { sv: `${input.title} · ${trip.name}`, en: `${input.title} · ${trip.name}` },
    href: `/trips/${trip.id}?tab=documents`,
  });
  return booking;
}

/** Cancels a demo booking: status → cancelled, and the linked stay / plan / train detail / expense follow. */
export function cancelDemoBooking(tripId: string, bookingId: string) {
  const trip = getTrip(tripId);
  const b = trip?.bookings.find((x) => x.id === bookingId);
  if (!trip || !b) return;
  tripActions.update(tripId, {
    bookings: trip.bookings.map((x) => (x.id === bookingId ? { ...x, status: "cancelled" as const } : x)),
    stays: trip.stays.map((s) => (b.kind === "accommodation" && s.destinationId === b.destinationId && s.name === b.title && s.bookingStatus === "booked" ? { ...s, bookingStatus: "cancelled" as const } : s)),
    activities: b.reference ? trip.activities.filter((a) => !(a.source === "booking" && a.refId === b.reference)) : trip.activities,
    trainDetails: trip.trainDetails.map((d) => (b.reference && d.bookingRef === b.reference ? { ...d, reservation: "todo" as const, bookingRef: "" } : d)),
    expenses: b.reference ? trip.expenses.filter((e) => !e.description.includes(b.reference)) : trip.expenses,
  });
}

export function nightsBetween(a: string, b: string) {
  if (!a || !b) return 0;
  return Math.max(0, Math.round((new Date(b + "T12:00:00Z").getTime() - new Date(a + "T12:00:00Z").getTime()) / 86_400_000));
}

export { tripEndDate };

export type TripLeg = { fromId: string; toId: string; date: string; leg: Leg; state: "booked" | "todo" | "notNeeded"; ref: string };
/** The trip's rail legs with what each needs (reservation required/recommended and whether it is booked). */
export function tripLegs(trip: Trip): TripLeg[] {
  const r = buildRoute(trip);
  return r.slice(1).map((p, i) => {
    const fromId = r[i].destination.id, toId = p.destination.id;
    const leg = getLeg(fromId, toId);
    const d = trip.trainDetails.find((x) => x.fromId === fromId && x.toId === toId);
    const booked = !!d && (d.reservation === "booked" || !!d.bookingRef);
    const state = booked ? "booked" : leg.reservation === "no" || d?.reservation === "not_needed" ? "notNeeded" : "todo";
    return { fromId, toId, date: p.arrival, leg, state, ref: d?.bookingRef ?? "" };
  });
}
