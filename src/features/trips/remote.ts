"use client";

/** Supabase persistence for trips. All access is scoped by RLS to the signed-in user. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { tripSchema, type Trip } from "./schema";

type TripRow = {
  id: string; name: string; start_date: string; origin_id: string; budget: number | string; currency: string;
  preferences: string[]; is_sample: boolean; created_at: string; updated_at: string;
  trip_stops: { id: string; destination_id: string; position: number; nights: number; note: string }[];
};

export async function fetchTrips(sb: SupabaseClient): Promise<Trip[]> {
  const { data, error } = await sb
    .from("trips")
    .select("id,name,start_date,origin_id,budget,currency,preferences,is_sample,created_at,updated_at,trip_stops(id,destination_id,position,nights,note)")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data as TripRow[]).flatMap((r) => {
    const parsed = tripSchema.safeParse({
      id: r.id,
      name: r.name,
      startDate: r.start_date,
      originId: r.origin_id,
      budget: Number(r.budget),
      currency: r.currency,
      preferences: r.preferences,
      isSample: r.is_sample,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      stops: [...r.trip_stops].sort((a, b) => a.position - b.position).map((s) => ({ id: s.id, destinationId: s.destination_id, nights: s.nights, note: s.note })),
    });
    return parsed.success ? [parsed.data] : [];
  });
}

const tripFields = (t: Trip) => ({
  name: t.name,
  start_date: t.startDate,
  origin_id: t.originId,
  budget: t.budget,
  currency: t.currency,
  preferences: t.preferences,
  is_sample: t.isSample,
});

/** Inserts or updates a trip and replaces its stops. `exists` avoids upserting the protected columns. */
export async function saveTrip(sb: SupabaseClient, t: Trip, exists: boolean) {
  const res = exists
    ? await sb.from("trips").update(tripFields(t)).eq("id", t.id)
    : await sb.from("trips").insert({ id: t.id, ...tripFields(t) });
  if (res.error) throw res.error;

  if (t.stops.length) {
    const { error } = await sb.from("trip_stops").upsert(
      t.stops.map((s, i) => ({ id: s.id, trip_id: t.id, destination_id: s.destinationId, position: i, nights: s.nights, note: s.note })),
    );
    if (error) throw error;
  }
  let del = sb.from("trip_stops").delete().eq("trip_id", t.id);
  if (t.stops.length) del = del.not("id", "in", `(${t.stops.map((s) => s.id).join(",")})`);
  const { error } = await del;
  if (error) throw error;
}

export async function deleteTrip(sb: SupabaseClient, id: string) {
  const { error } = await sb.from("trips").delete().eq("id", id);
  if (error) throw error;
}
