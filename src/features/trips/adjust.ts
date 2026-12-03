import { bestAddition, dropCandidates } from "@/features/route/candidates";
import { destinationById } from "@/features/destinations/data";
import { estimateTrip } from "./estimate";
import { passCheck } from "./journey";
import { uid } from "./store";
import { splitStops } from "./homeward";
import type { Stop, Trip } from "./schema";

export type AdjustOption = { id: "nights" | "addPlace" | "trimNights" | "dropPlace" | "cheaper"; stops: Stop[]; planning?: Partial<Trip["planning"]>; added?: string; removed?: string };

const weight = (id: string) => (destinationById[id]?.tags.includes("city") ? 1.3 : 1);

/** Spread `delta` nights over stops (cities first); negative delta trims the longest stays, never below 1. */
function spread(stops: Stop[], delta: number): Stop[] {
  const out = stops.map((s) => ({ ...s }));
  if (!out.length) return out;
  for (let k = 0; k < Math.abs(delta); k++) {
    if (delta > 0) {
      const i = out.reduce((bi, s, j) => (s.nights / weight(s.destinationId) < out[bi].nights / weight(out[bi].destinationId) ? j : bi), 0);
      out[i].nights = Math.min(30, out[i].nights + 1);
    } else {
      const i = out.reduce((bi, s, j) => (s.nights > out[bi].nights ? j : bi), 0);
      if (out[i].nights <= 1) break;
      out[i].nights -= 1;
    }
  }
  return out;
}

/**
 * Concrete ways to change the trip to a new length and/or budget. Nothing is applied here – the UI shows each
 * option's effect (places, nights, dates, travel days, estimate) and the user picks one.
 */
export function adjustOptions(full: Trip, newDays: number, newBudget: number): AdjustOption[] {
  // Only the main route is adjusted; the journey home (its own part of the trip) is kept as it is.
  const { main, home } = splitStops(full);
  const homeNights = home.reduce((a, s) => a + s.nights, 0);
  const trip = { ...full, stops: main };
  newDays -= homeNights;
  const nights = trip.stops.reduce((a, s) => a + s.nights, 0);
  const delta = newDays - 1 - nights;
  const roundTrip = trip.planning.roundTrip;
  const out: AdjustOption[] = [];
  if (delta > 0) {
    out.push({ id: "nights", stops: spread(trip.stops, delta) });
    if (delta >= 2) {
      const add = bestAddition(trip.originId, trip.stops.map((s) => s.destinationId), trip.preferences.filter((p) => ["city", "coast", "mountains", "culture", "food", "nightlife"].includes(p)) as never, roundTrip);
      if (add) {
        const withNew = [...trip.stops];
        const n = Math.min(3, delta);
        withNew.splice(add.at, 0, { id: uid(), destinationId: add.id, nights: n, note: "" });
        out.push({ id: "addPlace", stops: spread(withNew, delta - n), added: add.id });
      }
    }
  } else if (delta < 0) {
    const trimmed = spread(trip.stops, delta);
    const short = trimmed.reduce((a, s) => a + s.nights, 0) > newDays - 1;
    if (!short) out.push({ id: "trimNights", stops: trimmed });
    if (trip.stops.length > 1) {
      const drop = dropCandidates(trip.originId, trip.stops.map((s) => s.destinationId), roundTrip, 1)[0];
      const rest = trip.stops.filter((s) => s.destinationId !== drop);
      const restNights = rest.reduce((a, s) => a + s.nights, 0);
      out.push({ id: "dropPlace", stops: spread(rest, newDays - 1 - restNights), removed: drop });
    }
  }
  for (const o of out) o.stops = [...o.stops, ...home];
  const base = out[0]?.stops ?? full.stops;
  if (newBudget > 0) {
    const levels = ["comfort", "normal", "budget"] as const;
    const at = levels.indexOf(trip.planning.budgetLevel);
    const cost = (lv: (typeof levels)[number]) => estimateTrip({ ...full, stops: base, budget: newBudget, planning: { ...trip.planning, budgetLevel: lv } }).total;
    if (cost(trip.planning.budgetLevel) > newBudget) {
      const cheaper = levels.slice(at + 1).find((lv) => cost(lv) <= newBudget) ?? levels[levels.length - 1];
      if (cheaper !== trip.planning.budgetLevel) out.push({ id: "cheaper", stops: base, planning: { budgetLevel: cheaper } });
    }
  }
  return out;
}

/** What an option would mean, for the preview. */
export function preview(trip: Trip, o: AdjustOption, newBudget: number) {
  const next: Trip = { ...trip, stops: o.stops, budget: newBudget, planning: { ...trip.planning, ...o.planning } };
  return { trip: next, estimate: estimateTrip(next).total, pass: passCheck(next) };
}
