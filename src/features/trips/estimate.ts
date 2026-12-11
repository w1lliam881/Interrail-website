import { destinationById } from "@/features/destinations/data";
import { evaluate } from "@/features/route/metrics";
import { haversineKm } from "@/features/route/distance";
import { buildRoute } from "./route";
import { estimateCategories, type Trip } from "./schema";

/**
 * A transparent cost MODEL – not prices. Rough per-person daily amounts for a mid-priced European country,
 * scaled by a coarse price level per country, converted with rounded exchange rates. Everything here is an
 * assumption the user can see and override; we never present it as a quote.
 */
export type EstimateCategory = (typeof estimateCategories)[number];
export type PriceLevel = 1 | 2 | 3 | 4; // low · medium · high · very high

const base: Record<Trip["planning"]["budgetLevel"], Record<EstimateCategory, number>> = {
  budget: { stay: 30, food: 25, local: 5, activities: 10, other: 5 },
  normal: { stay: 65, food: 45, local: 8, activities: 20, other: 10 },
  comfort: { stay: 130, food: 75, local: 15, activities: 35, other: 20 },
};
const levelFactor: Record<PriceLevel, number> = { 1: 0.65, 2: 1, 3: 1.3, 4: 1.6 };

/** Coarse, rounded price levels (relative cost of living) – deliberately only four steps. */
const priceLevel: Record<string, PriceLevel> = {
  CH: 4, NO: 4, DK: 4, IE: 4, LU: 4,
  SE: 3, FI: 3, GB: 3, NL: 3, BE: 3, AT: 3, DE: 3, FR: 3,
  IT: 2, ES: 2, PT: 2, SI: 2, EE: 2, GR: 2, CZ: 2, HR: 2, LV: 2, LT: 2, SK: 2,
  PL: 1, HU: 1, RO: 1, BG: 1, RS: 1, BA: 1, MK: 1, TR: 1,
};
export const priceLevelOf = (cc: string): PriceLevel => priceLevel[cc] ?? 2;

/** Rounded EUR exchange rates, only to show the model in the trip's currency. */
const eurTo: Record<string, number> = { EUR: 1, SEK: 11.5, NOK: 11.7, DKK: 7.46, GBP: 0.85, USD: 1.08 };
/** Default assumption for one seat reservation (varies a lot by country and train). */
const RESERVATION_EUR = 15;
/** Ordinary tickets: a coarse per-km model (no fares are looked up). Only used when the trip has no pass. */
const TICKET_EUR_PER_KM = 0.12;

const round = (n: number) => (n >= 1000 ? Math.round(n / 50) * 50 : n >= 100 ? Math.round(n / 10) * 10 : Math.round(n));

export function estimateTrip(trip: Trip) {
  const fx = eurTo[trip.currency] ?? 1;
  const people = trip.travellers;
  const pl = trip.planning;
  const own = pl.costs ?? {};
  const daily = (cc: string) =>
    Object.fromEntries(
      estimateCategories.map((c) => [c, own[c] ?? round(base[pl.budgetLevel][c] * levelFactor[priceLevelOf(cc)] * fx)]),
    ) as Record<EstimateCategory, number>;

  const route = buildRoute(trip);
  const places = route.slice(1).filter((p) => p.nights > 0).map((p) => {
    const perDay = daily(p.destination.cc);
    const perPerson = Object.values(perDay).reduce((a, b) => a + b, 0);
    return { stopId: p.stopId!, destination: p.destination, nights: p.nights, level: priceLevelOf(p.destination.cc), perDay, perPersonDay: perPerson, total: perPerson * p.nights * people };
  });

  const ids = [...route.map((p) => p.destination.id), ...(pl.roundTrip && route.length > 1 ? [trip.originId] : [])];
  const reservations = evaluate(ids).legs.filter((l) => l.reservation === "required").length;
  const perReservation = pl.reservationCost ?? round(RESERVATION_EUR * fx);
  const reservationTotal = reservations * perReservation * people;
  const passTotal = pl.travelMode !== "tickets" && pl.passPrice && !pl.passPurchased ? pl.passPrice * people : 0;
  const legsKm = evaluate(ids).legs.reduce((a, l) => {
    const f = destinationById[l.from], t2 = destinationById[l.to];
    return f && t2 ? a + haversineKm(f, t2) * 1.25 : a; // rail is longer than the straight line
  }, 0);
  const ticketTotal = pl.travelMode === "tickets" ? round(legsKm * TICKET_EUR_PER_KM * fx) * people : 0;

  const stayTotal = places.reduce((a, p) => a + p.total, 0);
  const total = stayTotal + reservationTotal + passTotal + ticketTotal;
  const cat = (c: EstimateCategory) => places.reduce((a, p) => a + p.perDay[c] * p.nights * people, 0);
  const byCategory = { train: reservationTotal + passTotal + ticketTotal, stay: cat("stay"), food: cat("food"), activities: cat("activities"), local: cat("local"), other: cat("other") };
  const nights = trip.stops.reduce((a, s) => a + s.nights, 0);
  return {
    places, reservations, perReservation, reservationTotal, passTotal, ticketTotal, total, byCategory,
    perDay: nights ? total / (nights + 1) : 0, people, currency: trip.currency,
    approxFx: trip.currency !== "EUR", custom: estimateCategories.filter((c) => own[c] != null),
    model: (cc: string) => daily(cc),
  };
}

export const destinationLevel = (id: string) => priceLevelOf(destinationById[id]?.cc ?? "");

/** Rough per-person daily cost in a country for a budget level – same model as the trip estimate. */
export function dailyEstimate(cc: string, level: Trip["planning"]["budgetLevel"], currency: string) {
  const fx = eurTo[currency] ?? 1;
  return round(estimateCategories.reduce((a, c) => a + base[level][c], 0) * levelFactor[priceLevelOf(cc)] * fx);
}

/** Rough per-person cost of the stays in a list of stops (stay, food, local transport, activities, other) – no train costs. */
export function stopsEstimate(stops: { cc: string; nights: number }[], level: Trip["planning"]["budgetLevel"], currency: string) {
  return round(stops.reduce((a, s) => a + dailyEstimate(s.cc, level, currency) * s.nights, 0));
}

/** The default assumption for one seat reservation, in a currency (same as the trip estimate). */
export const reservationEstimate = (currency: string) => round(RESERVATION_EUR * (eurTo[currency] ?? 1));

/** Rough per-person daily cost at a price level (1–4) and budget level – the same model, for filters and legends. */
export function levelDaily(level: PriceLevel, budget: Trip["planning"]["budgetLevel"], currency: string) {
  const fx = eurTo[currency] ?? 1;
  return round(estimateCategories.reduce((a, c) => a + base[budget][c], 0) * levelFactor[level] * fx);
}
