/**
 * Trip cost ESTIMATE (never real prices). Simple, transparent rules:
 *   price level per region (EUR per person per night/day) × nights × travellers, plus a rough rail cost
 *   (pass or point-to-point by distance) and typical seat-reservation fees.
 * Demo bookings from Travel Hub replace the estimate for what they cover (they are fictional too – labelled "Demo").
 * Everything is converted to the trip currency with fixed, rounded rates – an estimate, not a quote.
 * The UI must always label these numbers as estimates (StatusTag "estimated").
 */
import { type Destination, type Region } from "@/features/destinations/data";
import { getLeg } from "@/features/route/rail-provider";
import { haversineKm } from "@/features/route/distance";
import { passById } from "@/features/pass/catalog";
import { buildRoute } from "./route";
import type { Booking, ExpenseCategory, Trip } from "./schema";

/** Per person, in EUR: a bed (hostel/simple hotel, per night), food per day, paid sights per day, local transport per day. */
export type PriceLevel = { bed: number; food: number; activities: number; local: number };

export const regionPriceLevels: Record<Region, PriceLevel> = {
  scandinavia: { bed: 58, food: 46, activities: 18, local: 9 },
  western: { bed: 48, food: 36, activities: 17, local: 7 },
  alps: { bed: 58, food: 42, activities: 20, local: 8 },
  central: { bed: 36, food: 28, activities: 13, local: 5 },
  southern: { bed: 40, food: 30, activities: 14, local: 6 },
  eastern: { bed: 24, food: 19, activities: 9, local: 3 },
  balkans: { bed: 22, food: 17, activities: 8, local: 3 },
  custom: { bed: 38, food: 28, activities: 12, local: 5 },
};

/** A few countries that clearly differ from their region's level. */
const countryFactor: Record<string, number> = { CH: 1.35, NO: 1.2, IS: 1.4, DK: 1.12, GB: 1.15, IE: 1.12, LU: 1.15, PT: 0.85, ES: 0.92, GR: 0.88, PL: 0.85, HU: 0.85, CZ: 0.9 };

/** Fixed, rounded conversion rates from EUR (estimate only). */
export const eurRates: Record<string, number> = { EUR: 1, SEK: 11.4, NOK: 11.7, DKK: 7.46, GBP: 0.85, USD: 1.08 };
export const convert = (amount: number, from: string, to: string) => (amount / (eurRates[from] ?? 1)) * (eurRates[to] ?? 1);

/** Rough adult 2nd-class pass levels in EUR (structure only – real prices change; always labelled as an estimate). */
const passEur = (id: string) => {
  const p = passById[id];
  if (!p) return 0;
  if (p.kind === "flexi") return 140 + (p.travelDays ?? 4) * 28;
  return 300 + (p.days ?? (p.months ?? 1) * 30) * 9;
};

export function priceLevel(d: Destination | undefined): PriceLevel {
  const base = regionPriceLevels[d?.region ?? "custom"] ?? regionPriceLevels.custom;
  const f = d ? countryFactor[d.cc] ?? 1 : 1;
  return { bed: base.bed * f, food: base.food * f, activities: base.activities * f, local: base.local * f };
}

export type StopEstimate = {
  stopId: string;
  destinationId: string;
  arrival: string;
  nights: number;
  accommodation: number;
  food: number;
  activities: number;
  other: number;
  total: number;
  /** Accommodation comes from a demo booking (not the estimate). */
  bookedStay: boolean;
};

export type LegEstimate = { from: string; to: string; date: string; amount: number; reservation: number; booked: boolean };

export type TripEstimate = {
  currency: string;
  total: number;
  byCategory: Record<ExpenseCategory, number>;
  stops: StopEstimate[];
  legs: LegEstimate[];
  /** Pass (booked demo pass or the pass the user chose), in trip currency. */
  pass: { amount: number; booked: boolean } | null;
  /** Sum of demo-booking prices included in the total. */
  fromBookings: number;
  days: number;
  perDay: number;
  perPerson: number;
  daily: { date: string; amount: number; destinationId: string }[];
  /** Trip budget target (0 = none) and difference (positive = over). */
  target: number;
  overBy: number;
};

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const live = (b: Booking) => b.demo && b.status !== "cancelled";

/** Estimated cost of the whole trip in its own currency – recalculated from the trip on every edit. */
export function estimateTrip(trip: Trip): TripEstimate {
  const cur = trip.currency;
  const pax = Math.max(1, trip.travellers);
  const share = pax > 1 ? 0.75 : 1; // rooms are shared – a bed costs less per person in a group
  const toCur = (eur: number) => convert(eur, "EUR", cur);
  const bk = (b: Booking) => convert(b.price, b.currency, cur);
  const route = buildRoute(trip);
  const bookings = trip.bookings.filter(live);

  // Places
  const stops: StopEstimate[] = route.slice(1).map((p) => {
    const lvl = priceLevel(p.destination);
    const nights = p.nights;
    const stayBookings = bookings.filter((b) => b.kind === "accommodation" && b.destinationId === p.destination.id);
    const actBookings = bookings.filter((b) => b.kind === "activity" && b.destinationId === p.destination.id);
    const estAcc = toCur(lvl.bed * nights * pax * share);
    const accommodation = stayBookings.length ? stayBookings.reduce((s, b) => s + bk(b), 0) : estAcc;
    const food = toCur(lvl.food * nights * pax);
    const estAct = toCur(lvl.activities * nights * pax);
    const activities = Math.max(estAct, actBookings.reduce((s, b) => s + bk(b), 0));
    const other = toCur(lvl.local * nights * pax);
    return {
      stopId: p.stopId!, destinationId: p.destination.id, arrival: p.arrival, nights,
      accommodation, food, activities, other, total: accommodation + food + activities + other, bookedStay: stayBookings.length > 0,
    };
  });

  // Rail
  const passBooking = bookings.find((b) => b.kind === "pass");
  const pass = passBooking ? { amount: bk(passBooking), booked: true } : trip.pass ? { amount: toCur(passEur(trip.pass.type) * pax), booked: false } : null;
  const trainBookings = bookings.filter((b) => b.kind === "train");
  const legs: LegEstimate[] = route.slice(1).map((p, i) => {
    const from = route[i].destination, to = p.destination;
    const leg = getLeg(from.id, to.id);
    const booked = trainBookings.filter((b) => b.destinationId === to.id && (!b.date || b.date === p.arrival));
    const resEur = leg.night ? 45 : leg.reservation === "required" ? 12 : leg.reservation === "recommended" ? 5 : 0;
    const ticketEur = Math.max(15, haversineKm(from, to) * 0.13);
    let amount: number;
    if (booked.length) amount = booked.reduce((s, b) => s + bk(b), 0);
    else amount = toCur((pass ? resEur : ticketEur + resEur) * pax);
    return { from: from.id, to: to.id, date: p.arrival, amount, reservation: toCur(resEur * pax), booked: booked.length > 0 };
  });
  const transport = (pass?.amount ?? 0) + legs.reduce((s, l) => s + l.amount, 0);

  const byCategory: Record<ExpenseCategory, number> = {
    transport,
    accommodation: stops.reduce((s, x) => s + x.accommodation, 0),
    food: stops.reduce((s, x) => s + x.food, 0),
    activities: stops.reduce((s, x) => s + x.activities, 0),
    other: stops.reduce((s, x) => s + x.other, 0),
  };
  const round = (n: number) => Math.round(n / (cur === "EUR" || cur === "GBP" || cur === "USD" ? 5 : 50)) * (cur === "EUR" || cur === "GBP" || cur === "USD" ? 5 : 50);
  (Object.keys(byCategory) as ExpenseCategory[]).forEach((k) => (byCategory[k] = round(byCategory[k])));
  const total = Object.values(byCategory).reduce((a, b) => a + b, 0);
  const nights = trip.stops.reduce((a, s) => a + s.nights, 0);
  const days = nights + 1;

  // Day by day: each night's share of its place + that day's train (the pass is spread over travel days).
  const travelDates = new Set(legs.map((l) => l.date));
  const passPerDay = pass && travelDates.size ? pass.amount / travelDates.size : 0;
  const dailyMap = new Map<string, { amount: number; destinationId: string }>();
  const addTo = (date: string, amount: number, destinationId: string) => {
    const cur = dailyMap.get(date) ?? { amount: 0, destinationId };
    dailyMap.set(date, { amount: cur.amount + amount, destinationId: cur.destinationId || destinationId });
  };
  for (const s of stops) for (let n = 0; n < s.nights; n++) addTo(addDays(s.arrival, n), s.total / s.nights, s.destinationId);
  for (const l of legs) addTo(l.date, l.amount + passPerDay, l.to);
  const daily = [...dailyMap.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, ...v }));

  const fromBookings = bookings.reduce((s, b) => s + bk(b), 0);
  return {
    currency: cur, total, byCategory, stops, legs, pass, fromBookings: Math.round(fromBookings), days,
    perDay: days ? total / days : 0, perPerson: total / pax, daily,
    target: trip.budget, overBy: trip.budget > 0 ? total - trip.budget : 0,
  };
}
