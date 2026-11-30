"use client";

/** Supabase persistence for trips. All access is scoped by RLS to the signed-in user. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { tripSchema, type Trip } from "./schema";

type TripRow = {
  id: string; name: string; start_date: string; origin_id: string; budget: number | string; currency: string;
  preferences: string[]; is_sample: boolean; created_at: string; updated_at: string;
  trip_stops: { id: string; destination_id: string; position: number; nights: number; note: string }[];
  train_legs: {
    id: string; from_destination: string | null; to_destination: string | null; travel_date: string | null; departs_time: string | null;
    arrives_time: string | null; operator: string | null; train_number: string | null; reservation_status: string | null; booking_reference: string | null;
  }[];
  interrail_passes: { pass_type: string; valid_from: string | null; notes: string }[];
};

const hhmm = (v: string | null) => (v ? v.slice(0, 5) : "");

export async function fetchTrips(sb: SupabaseClient): Promise<Trip[]> {
  const { data, error } = await sb
    .from("trips")
    .select("id,name,start_date,origin_id,budget,currency,preferences,is_sample,created_at,updated_at,trip_stops(id,destination_id,position,nights,note),train_legs(id,from_destination,to_destination,travel_date,departs_time,arrives_time,operator,train_number,reservation_status,booking_reference),interrail_passes(pass_type,valid_from,notes)")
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
      trainDetails: (r.train_legs ?? [])
        .filter((l) => l.from_destination && l.to_destination && l.travel_date)
        .map((l) => ({
          id: l.id, fromId: l.from_destination!, toId: l.to_destination!, date: l.travel_date!, departs: hhmm(l.departs_time), arrives: hhmm(l.arrives_time),
          operator: l.operator ?? "", trainNumber: l.train_number ?? "", reservation: (l.reservation_status ?? "") as "", bookingRef: l.booking_reference ?? "",
        })),
      pass: r.interrail_passes?.[0] ? { type: r.interrail_passes[0].pass_type, validFrom: r.interrail_passes[0].valid_from ?? "", notes: r.interrail_passes[0].notes } : null,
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
  await saveExtras(sb, t);
}

/** Replaces the trip's user-entered train details and pass record. */
async function saveExtras(sb: SupabaseClient, t: Trip) {
  let r = await sb.from("train_legs").delete().eq("trip_id", t.id);
  if (r.error) throw r.error;
  if (t.trainDetails.length) {
    r = await sb.from("train_legs").insert(
      t.trainDetails.map((d) => ({
        id: d.id, trip_id: t.id, from_destination: d.fromId, to_destination: d.toId, travel_date: d.date,
        departs_time: d.departs || null, arrives_time: d.arrives || null, operator: d.operator || null, train_number: d.trainNumber || null,
        reservation_status: d.reservation || null, booking_reference: d.bookingRef || null, source: "manual", status: "confirmed",
      })),
    );
    if (r.error) throw r.error;
  }
  r = await sb.from("interrail_passes").delete().eq("trip_id", t.id);
  if (r.error) throw r.error;
  if (t.pass) {
    r = await sb.from("interrail_passes").insert({ trip_id: t.id, pass_type: t.pass.type, valid_from: t.pass.validFrom || null, notes: t.pass.notes });
    if (r.error) throw r.error;
  }
}

export async function deleteTrip(sb: SupabaseClient, id: string) {
  const { error } = await sb.from("trips").delete().eq("id", id);
  if (error) throw error;
}
