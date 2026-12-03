import { passById, type PassOption } from "@/features/pass/catalog";
import { buildRoute, tripEndDate } from "./route";
import type { Trip } from "./schema";

export type LegPart = "outbound" | "between" | "return";
export type JourneyLeg = { from: string; to: string; date: string; part: LegPart };

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * Every train journey of the trip in order, with its calendar date: the outbound journey from home, the
 * journeys between places and – for a round trip – the journey home on the last day.
 */
export function journeyLegs(trip: Pick<Trip, "originId" | "startDate" | "stops" | "planning">): JourneyLeg[] {
  const route = buildRoute(trip as Trip);
  const home = new Set(trip.planning?.homeward?.stopIds ?? []);
  const legs: JourneyLeg[] = [];
  for (let i = 1; i < route.length; i++) {
    const part = home.has(route[i].stopId ?? "") ? "return" : i === 1 ? "outbound" : "between";
    legs.push({ from: route[i - 1].destination.id, to: route[i].destination.id, date: route[i].arrival, part });
  }
  const last = route[route.length - 1];
  if (trip.planning?.roundTrip !== false && route.length > 1 && last.destination.id !== trip.originId) {
    legs.push({ from: last.destination.id, to: trip.originId, date: tripEndDate(trip as Trip), part: "return" });
  }
  return legs;
}

/**
 * Interrail counts travel *days*, not trains: any number of trains on one calendar day uses one travel day.
 * (A direct night train leaving after 19:00 only uses the arrival day – the count stays the same.)
 */
export function travelDayDates(legs: JourneyLeg[]): string[] {
  return [...new Set(legs.map((l) => l.date))].sort();
}

/** Calendar days of the trip, from departure to the last day, marked as travel or stay days. */
export function tripCalendar(trip: Trip) {
  const legs = journeyLegs(trip);
  const travel = new Set(travelDayDates(legs));
  const nights = trip.stops.reduce((a, s) => a + s.nights, 0);
  const route = buildRoute(trip);
  return Array.from({ length: nights + 1 }, (_, i) => {
    const date = addDays(trip.startDate, i);
    const at = [...route].reverse().find((p, k) => k < route.length - 1 && p.arrival <= date && p.stopId);
    return { date, travel: travel.has(date), place: at?.destination.id ?? null };
  });
}

export type PassCheck = {
  pass: PassOption | null;
  travelDays: number;
  /** Travel days the pass allows (Infinity for continuous passes). */
  allowed: number;
  remaining: number;
  tripDays: number;
  /** The whole trip fits inside the pass's validity window. */
  withinValidity: boolean;
  ok: boolean;
  roundTrip: boolean;
};

export function passCheck(trip: Trip): PassCheck {
  const legs = journeyLegs(trip);
  const travelDays = travelDayDates(legs).length;
  const tripDays = trip.stops.reduce((a, s) => a + s.nights, 0) + 1;
  const pass = trip.pass ? passById[trip.pass.type] ?? null : null;
  const allowed = !pass ? Infinity : pass.kind === "continuous" ? Infinity : pass.travelDays!;
  const withinValidity = !pass || tripDays <= pass.windowDays;
  return {
    pass, travelDays, allowed, remaining: allowed === Infinity ? Infinity : allowed - travelDays, tripDays, withinValidity,
    ok: travelDays <= allowed && withinValidity, roundTrip: trip.planning?.roundTrip !== false,
  };
}

/** How many places a trip can have for a pass: every place adds a travel day; a round trip also needs the day home. */
export function maxStopsForPass(pass: PassOption | null | undefined, roundTrip: boolean): number {
  if (!pass || pass.kind === "continuous") return Infinity;
  return Math.max(1, pass.travelDays! - (roundTrip ? 1 : 0));
}

/**
 * The place the trip is "at": during the trip, today's city; before or after it, the first place.
 * `day` is the date the day plan should show (today during the trip, else the first full day there).
 */
export function tripFocus(trip: Trip, today = new Date().toISOString().slice(0, 10)) {
  const route = buildRoute(trip).slice(1);
  if (!route.length) return null;
  const during = route.find((p) => p.nights > 0 && today >= p.arrival && today < addDays(p.arrival, p.nights));
  const point = during ?? route.find((p) => p.nights > 0) ?? route[0];
  const day = during ? today : point.nights > 1 ? addDays(point.arrival, 1) : point.arrival;
  const next = route[route.indexOf(point) + (during ? 1 : 0)] ?? point;
  return { point, day, during: !!during, next };
}
