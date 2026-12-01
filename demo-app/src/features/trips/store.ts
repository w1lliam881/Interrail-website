"use client";

/**
 * Trip store for the demo – local-first, one shared "database" in this browser.
 * Trips are self-contained documents (route, plans, bookings, journal and – for group trips – members, ideas,
 * votes, shared expenses and chat). Seeded with demo trips on first visit; `resetDemo()` restores them.
 * Components only use the hooks and `tripActions`.
 */
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { bookingSchema, tripSchema, type Activity, type Booking, type Expense, type PassRecord, type SavedRoute, type Stay, type Stop, type TrainDetail, type Trip, type TripInput } from "./schema";
import { registerPlaces, type CustomPlace } from "@/features/destinations/registry";
import { realignToStops } from "./dates";
import { seedTrips } from "@/features/demo/seed-trips";

const registerAll = (trips: Trip[]) => trips.forEach((t) => registerPlaces(t.customPlaces));

export const TRIPS_KEY = "otr.demo.trips.v1";
export type SyncState = "idle" | "saving" | "error";

let cache: Trip[] | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readLocal(): Trip[] {
  try {
    const raw = localStorage.getItem(TRIPS_KEY);
    if (raw === null) {
      const res = z.array(tripSchema).safeParse(seedTrips());
      if (!res.success) console.error("[demo] seed trips invalid", res.error.issues.slice(0, 5));
      const seeded = res.success ? res.data : [];
      writeLocal(seeded);
      registerAll(seeded);
      return seeded;
    }
    const parsed = z.array(tripSchema).safeParse(JSON.parse(raw));
    if (!parsed.success) console.error("[demo] stored trips invalid", parsed.error.issues.slice(0, 5));
    const trips = parsed.success ? parsed.data : [];
    registerAll(trips);
    return trips;
  } catch {
    return [];
  }
}
function writeLocal(trips: Trip[]) {
  try {
    localStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
  } catch {}
}

function read(): Trip[] | null {
  if (cache === null) cache = readLocal();
  return cache;
}

function commit(trips: Trip[]) {
  registerAll(trips);
  cache = trips;
  emit();
  writeLocal(trips);
}

/** Drops the in-memory copy (used by the demo reset). */
export function reloadTrips() {
  cache = null;
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === TRIPS_KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

/** Returns null while loading (SSR / before hydration). */
export function useTrips(): Trip[] | null {
  return useSyncExternalStore<Trip[] | null>(subscribe, read, () => null);
}

export function useTrip(id: string) {
  const trips = useTrips();
  return trips === null ? undefined : trips.find((t) => t.id === id) ?? null;
}

/** Kept for components from the main site; the demo is always local. */
export function useSyncState(): { state: SyncState; mode: "local" } {
  return { state: "idle", mode: "local" };
}

/** Synchronous read for actions outside React. */
export function getTrips(): Trip[] {
  return read() ?? [];
}
export function getTrip(id: string): Trip | undefined {
  return getTrips().find((t) => t.id === id);
}

export const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2));
const now = () => new Date().toISOString();
const all = () => read() ?? [];

export const tripActions = {
  create(input: TripInput & Partial<Pick<Trip, "stops" | "group" | "style" | "cover" | "notes">>, opts: { isSample?: boolean } = {}): Trip {
    const t: Trip = tripSchema.parse({
      stops: [], ...input, travellers: input.travellers ?? 1, id: uid(), isSample: opts.isSample ?? false,
      createdAt: now(), updatedAt: now(),
    });
    commit([t, ...all()]);
    return t;
  },
  update(id: string, patch: Partial<Omit<Trip, "id" | "createdAt">>) {
    commit(
      all().map((t) => {
        if (t.id !== id) return t;
        // Route edits carry the city's own plans along (single place for this rule – see features/trips/dates).
        const carry = patch.stops && !patch.startDate && !patch.activities && !patch.stays ? realignToStops(t, patch.stops) : null;
        return tripSchema.parse({ ...t, ...patch, ...(carry ?? {}), updatedAt: now() });
      }),
    );
  },
  /** Puts a deleted trip back (used by "Undo"). */
  restore(trip: Trip) {
    if (all().some((t) => t.id === trip.id)) return;
    commit([trip, ...all()]);
  },
  remove(id: string) {
    commit(all().filter((t) => t.id !== id));
  },
  /** Adds a place found via free search. It is remembered with the trip so the route can always resolve it. */
  addCustomStop(id: string, place: CustomPlace, nights = 2) {
    const t = all().find((x) => x.id === id);
    if (!t) return;
    registerPlaces([place]);
    const customPlaces = t.customPlaces.some((p) => p.id === place.id) ? t.customPlaces : [...t.customPlaces, place];
    this.update(id, { customPlaces, stops: [...t.stops, { id: uid(), destinationId: place.id, nights, note: "" }] });
  },
  addStop(id: string, destinationId: string, nights = 2) {
    const t = all().find((x) => x.id === id);
    if (t) this.update(id, { stops: [...t.stops, { id: uid(), destinationId, nights, note: "" }] });
  },
  updateStop(id: string, stopId: string, patch: Partial<Omit<Stop, "id">>) {
    const t = all().find((x) => x.id === id);
    if (t) this.update(id, { stops: t.stops.map((s) => (s.id === stopId ? { ...s, ...patch } : s)) });
  },
  removeStop(id: string, stopId: string) {
    const t = all().find((x) => x.id === id);
    if (t) this.update(id, { stops: t.stops.filter((s) => s.id !== stopId) });
  },
  /** Saves (adds or replaces) the user's own details for the train between two places. */
  saveTrainDetail(id: string, detail: Omit<TrainDetail, "id"> & { id?: string }) {
    const t = all().find((x) => x.id === id);
    if (!t) return;
    const rest = t.trainDetails.filter((d) => d.id !== detail.id && !(d.fromId === detail.fromId && d.toId === detail.toId));
    this.update(id, { trainDetails: [...rest, { ...detail, id: detail.id ?? uid() }] });
  },
  removeTrainDetail(id: string, detailId: string) {
    const t = all().find((x) => x.id === id);
    if (t) this.update(id, { trainDetails: t.trainDetails.filter((d) => d.id !== detailId) });
  },
  saveExpense(id: string, e: Omit<Expense, "id"> & { id?: string }) {
    const t = all().find((x) => x.id === id);
    if (t) this.update(id, { expenses: [...t.expenses.filter((x) => x.id !== e.id), { ...e, id: e.id ?? uid() }] });
  },
  setExpenses(id: string, expenses: Expense[]) {
    this.update(id, { expenses });
  },
  saveBooking(id: string, b: Omit<z.input<typeof bookingSchema>, "id"> & { id?: string }): Booking | null {
    const t = all().find((x) => x.id === id);
    if (!t) return null;
    const saved = bookingSchema.parse({ createdAt: now(), ...b, id: b.id ?? uid() });
    this.update(id, { bookings: [...t.bookings.filter((x) => x.id !== saved.id), saved] });
    return saved;
  },
  setBookings(id: string, bookings: Booking[]) {
    this.update(id, { bookings });
  },
  /** Copies a trip with new ids. Booking files are not shared between copies (only their details are). */
  duplicate(id: string, nameSuffix: string): Trip | null {
    const t = all().find((x) => x.id === id);
    if (!t) return null;
    const stops = t.stops.map((s) => ({ ...s, id: uid() }));
    const copy: Trip = {
      ...t, id: uid(), name: `${t.name}${nameSuffix}`.slice(0, 80), isSample: false, stops,
      trainDetails: t.trainDetails.map((d) => ({ ...d, id: uid() })),
      expenses: t.expenses.map((e) => ({ ...e, id: uid() })),
      bookings: t.bookings.map((b) => ({ ...b, id: uid(), filePath: "", fileName: "" })),
      stays: t.stays.map((x) => ({ ...x, id: uid() })),
      activities: t.activities.map((x) => ({ ...x, id: uid() })),
      savedRoutes: t.savedRoutes.map((r) => ({ ...r, id: uid() })),
      journal: [], group: null,
      createdAt: now(), updatedAt: now(),
    };
    commit([copy, ...all()]);
    return copy;
  },
  saveRoute(id: string, name: string) {
    const t = all().find((x) => x.id === id);
    if (!t) return;
    const r: SavedRoute = { id: uid(), name, createdAt: now(), stops: t.stops.map((s) => ({ destinationId: s.destinationId, nights: s.nights })) };
    this.update(id, { savedRoutes: [r, ...t.savedRoutes].slice(0, 10) });
  },
  removeSavedRoute(id: string, routeId: string) {
    const t = all().find((x) => x.id === id);
    if (t) this.update(id, { savedRoutes: t.savedRoutes.filter((r) => r.id !== routeId) });
  },
  /** Replaces the route with a saved/suggested one. Existing stops for the same place keep their notes. */
  applyRoute(id: string, route: { destinationId: string; nights: number }[]) {
    const t = all().find((x) => x.id === id);
    if (!t) return;
    const pool = [...t.stops];
    const stops = route.map((r) => {
      const i = pool.findIndex((s) => s.destinationId === r.destinationId);
      const kept = i >= 0 ? pool.splice(i, 1)[0] : null;
      return { id: kept?.id ?? uid(), destinationId: r.destinationId, nights: r.nights, note: kept?.note ?? "" };
    });
    this.update(id, { stops });
  },
  saveStay(id: string, stay: Omit<Stay, "id"> & { id?: string }) {
    const t = all().find((x) => x.id === id);
    if (t) this.update(id, { stays: [...t.stays.filter((x) => x.id !== stay.id), { ...stay, id: stay.id ?? uid() }] });
  },
  setStays(id: string, stays: Stay[]) {
    this.update(id, { stays });
  },
  saveActivity(id: string, a: Omit<Activity, "id"> & { id?: string }) {
    const t = all().find((x) => x.id === id);
    if (t) this.update(id, { activities: [...t.activities.filter((x) => x.id !== a.id), { ...a, id: a.id ?? uid() }] });
  },
  setActivities(id: string, activities: Activity[]) {
    this.update(id, { activities });
  },
  setPass(id: string, pass: PassRecord | null) {
    this.update(id, { pass });
  },
  reorderStops(id: string, stops: Stop[]) {
    this.update(id, { stops });
  },
};
