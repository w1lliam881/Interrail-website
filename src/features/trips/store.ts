"use client";

/**
 * Phase 2 persistence: trips live in this browser's localStorage.
 * Phase 3 replaces this module's internals with Supabase while keeping the same API.
 */
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { tripSchema, type Stop, type Trip, type TripInput } from "./schema";

const KEY = "otr.trips.v1";
const listeners = new Set<() => void>();
let cache: Trip[] | null = null;

function read(): Trip[] {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = z.array(tripSchema).safeParse(raw ? JSON.parse(raw) : []);
    cache = parsed.success ? parsed.data : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(trips: Trip[]) {
  cache = trips;
  try {
    localStorage.setItem(KEY, JSON.stringify(trips));
  } catch {}
  listeners.forEach((l) => l());
}

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2));
const now = () => new Date().toISOString();

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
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

/** Returns null during SSR / before hydration so callers can render a neutral state. */
export function useTrips(): Trip[] | null {
  return useSyncExternalStore<Trip[] | null>(subscribe, read, () => null);
}

export function useTrip(id: string) {
  const trips = useTrips();
  return trips === null ? undefined : trips.find((t) => t.id === id) ?? null;
}

export const tripActions = {
  create(input: TripInput): Trip {
    const t: Trip = { ...input, id: uid(), stops: [], createdAt: now(), updatedAt: now() };
    write([t, ...read()]);
    return t;
  },
  update(id: string, patch: Partial<Omit<Trip, "id" | "createdAt">>) {
    write(read().map((t) => (t.id === id ? tripSchema.parse({ ...t, ...patch, updatedAt: now() }) : t)));
  },
  remove(id: string) {
    write(read().filter((t) => t.id !== id));
  },
  addStop(id: string, destinationId: string, nights = 2) {
    const t = read().find((x) => x.id === id);
    if (!t) return;
    const stop: Stop = { id: uid(), destinationId, nights, note: "" };
    this.update(id, { stops: [...t.stops, stop] });
  },
  updateStop(id: string, stopId: string, patch: Partial<Omit<Stop, "id">>) {
    const t = read().find((x) => x.id === id);
    if (t) this.update(id, { stops: t.stops.map((s) => (s.id === stopId ? { ...s, ...patch } : s)) });
  },
  removeStop(id: string, stopId: string) {
    const t = read().find((x) => x.id === id);
    if (t) this.update(id, { stops: t.stops.filter((s) => s.id !== stopId) });
  },
  reorderStops(id: string, stops: Stop[]) {
    this.update(id, { stops });
  },
};
