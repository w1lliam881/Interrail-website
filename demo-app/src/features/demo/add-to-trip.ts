"use client";

/**
 * One rule for "add this to a trip", used by Explore, destination pages, gems, stories, Community and
 * group ideas. Never changes anything the user didn't ask for: it only appends.
 *  - destination → appended as a stop (unless it is already in the route)
 *  - gem         → its town is appended as a stop if missing, then the gem becomes a plan on that stop
 *  - story/post with a route → see `tripFromRoute`
 */
import { destinationById } from "@/features/destinations/data";
import { buildRoute } from "@/features/trips/route";
import { getTrip, tripActions, uid } from "@/features/trips/store";
import type { Trip } from "@/features/trips/schema";
import { gemById } from "./content/gems";
import type { ItemRef } from "./types";
import type { Locale } from "@/i18n/provider";

export type AddResult = { ok: boolean; addedStop: boolean; addedPlan: boolean; already: boolean; destinationId: string | null };

export function itemDestination(ref: ItemRef): string | null {
  if (ref.kind === "destination") return destinationById[ref.id] ? ref.id : null;
  if (ref.kind === "gem") return gemById[ref.id]?.destinationId ?? null;
  return null;
}

export function tripHasItem(trip: Trip, ref: ItemRef) {
  if (ref.kind === "destination") return trip.originId === ref.id || trip.stops.some((s) => s.destinationId === ref.id);
  if (ref.kind === "gem") return trip.activities.some((a) => a.source === "gem" && a.refId === ref.id);
  return false;
}

export function addItemToTrip(tripId: string, ref: ItemRef, locale: Locale, nights = 2): AddResult {
  const trip = getTrip(tripId);
  const destinationId = itemDestination(ref);
  if (!trip || !destinationId) return { ok: false, addedStop: false, addedPlan: false, already: false, destinationId };
  if (tripHasItem(trip, ref)) return { ok: true, addedStop: false, addedPlan: false, already: true, destinationId };

  const inRoute = trip.originId === destinationId || trip.stops.some((s) => s.destinationId === destinationId);
  let addedStop = false;
  if (!inRoute) {
    tripActions.addStop(tripId, destinationId, ref.kind === "gem" ? 1 : nights);
    addedStop = true;
  }
  if (ref.kind === "gem") {
    const g = gemById[ref.id];
    const fresh = getTrip(tripId)!;
    const point = buildRoute(fresh).find((p) => p.destination.id === destinationId);
    tripActions.saveActivity(tripId, {
      destinationId, date: point?.arrival ?? "", title: g.name[locale], time: "", url: "",
      notes: g.howTo[locale], source: "gem", refId: g.id,
    });
    return { ok: true, addedStop, addedPlan: true, already: false, destinationId };
  }
  return { ok: true, addedStop, addedPlan: false, already: false, destinationId };
}

function defaultStart() {
  const d = new Date();
  d.setDate(d.getDate() + 45);
  return d.toISOString().slice(0, 10);
}

/** Creates a new personal trip from a shared route (story, community post, curated journey) or a single item. */
export function tripFromRoute(opts: {
  name: string;
  originId?: string;
  stops: { destinationId: string; nights: number }[];
  locale: Locale;
  startDate?: string;
  travellers?: number;
}): Trip {
  const sv = opts.locale === "sv";
  const t = tripActions.create({
    name: opts.name.slice(0, 80),
    startDate: opts.startDate ?? defaultStart(),
    originId: opts.originId ?? "stockholm",
    budget: sv ? 12000 : 1100,
    currency: sv ? "SEK" : "EUR",
    preferences: [],
    travellers: opts.travellers ?? 1,
    stops: opts.stops.filter((s) => destinationById[s.destinationId]).map((s) => ({ id: uid(), destinationId: s.destinationId, nights: s.nights, note: "" })),
  });
  return t;
}
