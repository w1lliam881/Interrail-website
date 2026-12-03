"use client";

/**
 * Trip store with two interchangeable backends:
 *  - local:  this browser's localStorage (guests, or when Supabase isn't configured)
 *  - remote: Supabase (signed-in users); writes are optimistic and debounced per trip.
 * Components only use the hooks and `tripActions`, so the backend can change without UI rewrites.
 */
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/client";
import { splitStops, syncHomeward } from "./homeward";
import { planningSchema, tripSchema, type Activity, type Booking, type Expense, type PassRecord, type SavedRoute, type Stay, type Stop, type TrainDetail, type Trip, type TripInput } from "./schema";
import { deleteTrip, fetchTrips, saveTrip } from "./remote";
import { registerPlaces, type CustomPlace } from "@/features/destinations/registry";
import { realignToStops } from "./dates";

const registerAll = (trips: Trip[]) => trips.forEach((t) => registerPlaces(t.customPlaces));

const KEY = "otr.trips.v1";
/** Offline copy of a signed-in user's trips on their own device; removed on sign-out. */
const remoteCacheKey = (userId: string) => `otr.offline.${userId}`;
let currentUser: string | null = null;
type Mode = "local" | "remote";
export type SyncState = "idle" | "saving" | "error";

let mode: Mode = "local";
let cache: Trip[] | null = null;
let sync: SyncState = "idle";
const known = new Set<string>(); // trip ids that exist remotely
const pending = new Map<string, ReturnType<typeof setTimeout>>();
const failed = new Set<string>();
let chain: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readLocal(): Trip[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = z.array(tripSchema).safeParse(raw ? JSON.parse(raw) : []);
    const trips = parsed.success ? parsed.data : [];
    registerAll(trips);
    return trips;
  } catch {
    return [];
  }
}
function writeLocal(trips: Trip[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(trips));
  } catch {}
}

function read(): Trip[] | null {
  if (mode === "local" && cache === null) cache = readLocal();
  return cache;
}

function setSync(s: SyncState) {
  if (sync !== s) {
    sync = s;
    emit();
  }
}

/** Serialises remote writes so the order of operations is preserved. */
function enqueue(task: () => Promise<void>, id: string) {
  setSync("saving");
  chain = chain
    .then(task)
    .then(() => {
      failed.delete(id);
      if (!pending.size && !failed.size) setSync("idle");
    })
    .catch(() => {
      failed.add(id);
      setSync("error");
    });
}

function persistRemote(id: string) {
  const sb = getSupabase();
  if (!sb) return;
  clearTimeout(pending.get(id));
  pending.set(
    id,
    setTimeout(() => {
      pending.delete(id);
      enqueue(async () => {
        const t = cache?.find((x) => x.id === id);
        if (!t) return;
        await saveTrip(sb, t, known.has(id));
        known.add(id);
      }, id);
    }, 400),
  );
  setSync("saving");
}

function saveOfflineCopy(trips: Trip[]) {
  if (!currentUser) return;
  try {
    localStorage.setItem(remoteCacheKey(currentUser), JSON.stringify(trips));
  } catch {}
}

function commit(trips: Trip[], changedId?: string, deletedId?: string) {
  registerAll(trips);
  cache = trips;
  emit();
  if (mode === "remote") saveOfflineCopy(trips);
  if (mode === "local") return writeLocal(trips);
  if (changedId) persistRemote(changedId);
  if (deletedId) {
    clearTimeout(pending.get(deletedId));
    pending.delete(deletedId);
    const sb = getSupabase();
    if (sb && known.has(deletedId)) enqueue(() => deleteTrip(sb, deletedId).then(() => void known.delete(deletedId)), deletedId);
  }
}

/** Called by the auth layer whenever the session changes. */
export async function setTripBackend(userId: string | null) {
  const next: Mode = userId ? "remote" : "local";
  if (next === "local") {
    if (currentUser) {
      try {
        localStorage.removeItem(remoteCacheKey(currentUser));
      } catch {}
    }
    currentUser = null;
    mode = "local";
    cache = readLocal();
    known.clear();
    emit();
    return;
  }
  mode = "remote";
  currentUser = userId;
  cache = null;
  emit();
  const sb = getSupabase();
  if (!sb) return;
  try {
    const trips = await fetchTrips(sb);
    registerAll(trips);
    known.clear();
    trips.forEach((t) => known.add(t.id));
    cache = trips;
    saveOfflineCopy(trips);
    setSync("idle");
  } catch {
    // Offline or unreachable: show the last copy saved on this device, if any.
    try {
      const raw = localStorage.getItem(remoteCacheKey(userId!));
      const parsed = z.array(tripSchema).safeParse(raw ? JSON.parse(raw) : []);
      cache = parsed.success ? parsed.data : [];
      cache.forEach((t) => known.add(t.id));
    } catch {
      cache = [];
    }
    setSync("error");
  }
  emit();
}

export function retrySync() {
  [...failed].forEach((id) => persistRemote(id));
}

/** Trips saved in this browser while signed out (offered for import after sign-in). */
export function localTripsForImport(): Trip[] {
  return typeof window === "undefined" ? [] : readLocal();
}

export async function importLocalTrips() {
  const local = readLocal();
  if (mode !== "remote" || !local.length) return;
  const existing = new Set((cache ?? []).map((t) => t.id));
  const fresh = local.filter((t) => !existing.has(t.id));
  commit([...fresh, ...(cache ?? [])]);
  fresh.forEach((t) => persistRemote(t.id));
  writeLocal([]);
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY && mode === "local") {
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

/** Returns null while loading (SSR, before hydration, or while fetching remote trips). */
export function useTrips(): Trip[] | null {
  return useSyncExternalStore<Trip[] | null>(subscribe, read, () => null);
}

export function useTrip(id: string) {
  const trips = useTrips();
  return trips === null ? undefined : trips.find((t) => t.id === id) ?? null;
}

export function useSyncState(): { state: SyncState; mode: Mode } {
  const state = useSyncExternalStore(subscribe, () => sync, () => "idle" as SyncState);
  const m = useSyncExternalStore(subscribe, () => mode, () => "local" as Mode);
  return { state, mode: m };
}

export const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2));
const now = () => new Date().toISOString();
const all = () => read() ?? [];

export const tripActions = {
  create(input: TripInput & { planning?: Partial<Trip["planning"]> }, opts: { isSample?: boolean } = {}): Trip {
    const t: Trip = {
      ...input, travellers: input.travellers ?? 1, id: uid(), stops: [], isSample: opts.isSample ?? false,
      trainDetails: [], pass: null, expenses: [], bookings: [], savedRoutes: [], stays: [], activities: [], customPlaces: [], planning: planningSchema.parse({ ...input.planning, homeward: { choice: "auto", ...input.planning?.homeward } }), createdAt: now(), updatedAt: now(),
    };
    commit([t, ...all()], t.id);
    return t;
  },
  update(id: string, patch: Partial<Omit<Trip, "id" | "createdAt">>) {
    commit(
      all().map((t) => {
        if (t.id !== id) return t;
        let merged = tripSchema.parse({ ...t, ...patch });
        // Editing a stop on the way home by hand makes the journey home the user's own.
        if (patch.stops && !patch.planning && merged.planning.homeward.choice !== "custom") {
          const before = splitStops(t).home, after = splitStops(merged).home;
          if (before.length && JSON.stringify(before) !== JSON.stringify(after)) merged = { ...merged, planning: { ...merged.planning, homeward: { ...merged.planning.homeward, choice: "custom" } } };
        }
        // The journey home follows the route (single place for this rule – see features/trips/homeward).
        const synced = patch.stops || patch.planning || patch.originId ? syncHomeward(merged, uid) : null;
        const stops = synced?.stops ?? merged.stops;
        const changed = JSON.stringify(stops) !== JSON.stringify(t.stops);
        // Route edits carry the city's own plans along (single place for this rule – see features/trips/dates).
        const carry = changed && !patch.startDate && !patch.activities && !patch.stays ? realignToStops(t, stops) : null;
        return tripSchema.parse({ ...merged, ...(synced ?? {}), ...(carry ?? {}), updatedAt: now() });
      }),
      id,
    );
  },
  /** Puts a deleted trip back (used by "Undo"). */
  restore(trip: Trip) {
    if (all().some((t) => t.id === trip.id)) return;
    commit([trip, ...all()], trip.id);
  },
  remove(id: string) {
    commit(all().filter((t) => t.id !== id), undefined, id);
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
  /** The user's own stop on the way home (a break or an overnight); the journey home becomes "custom". */
  addHomewardStop(id: string, destinationId: string, nights = 1, at?: number) {
    const t = all().find((x) => x.id === id);
    if (!t) return;
    const h = t.planning.homeward;
    const homeIds = h.stopIds.filter((x) => t.stops.some((s) => s.id === x));
    const stop = { id: uid(), destinationId, nights, note: "" };
    const next = [...homeIds];
    next.splice(at ?? next.length, 0, stop.id);
    this.update(id, { stops: [...t.stops, stop], planning: { ...t.planning, homeward: { ...h, choice: "custom", stopIds: next } } });
  },
  /** Sets the journey home: an option kind, or the user's own stops. */
  setHomeward(id: string, patch: Partial<Trip["planning"]["homeward"]>) {
    const t = all().find((x) => x.id === id);
    if (t) this.update(id, { planning: { ...t.planning, homeward: { ...t.planning.homeward, ...patch } } });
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
  saveBooking(id: string, b: Omit<Booking, "id"> & { id?: string }) {
    const t = all().find((x) => x.id === id);
    if (t) this.update(id, { bookings: [...t.bookings.filter((x) => x.id !== b.id), { ...b, id: b.id ?? uid() }] });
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
      createdAt: now(), updatedAt: now(),
    };
    commit([copy, ...all()], copy.id);
    return copy;
  },
  saveRoute(id: string, name: string) {
    const t = all().find((x) => x.id === id);
    if (!t) return;
    const r: SavedRoute = { id: uid(), name, createdAt: now(), stops: splitStops(t).main.map((s) => ({ destinationId: s.destinationId, nights: s.nights })) };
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
    const { main, home } = splitStops(t);
    const pool = [...main];
    const stops = route.map((r) => {
      const i = pool.findIndex((s) => s.destinationId === r.destinationId);
      const kept = i >= 0 ? pool.splice(i, 1)[0] : null;
      return { id: kept?.id ?? uid(), destinationId: r.destinationId, nights: r.nights, note: kept?.note ?? "" };
    });
    this.update(id, { stops: [...stops, ...home] });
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
