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
  expenses: { id: string; amount: number | string; currency: string; category: string; spent_on: string; description: string; is_estimate: boolean }[];
  bookings: { id: string; kind: string; title: string; reference: string | null; notes: string; file_path: string | null; starts_on: string | null }[];
  travellers?: number;
  saved_routes?: unknown;
  custom_places?: unknown;
  planning?: unknown;
  stays?: {
    id: string; destination_id: string | null; name: string; kind: string; url: string | null; check_in: string | null; check_out: string | null;
    booking_status: string; notes: string;
  }[];
  itinerary_items?: { id: string; destination_id: string | null; day: string | null; title: string; starts_at: string | null; details: string; url: string | null; source: string; ref_id: string | null }[];
};

const BASE_SELECT =
  "id,name,start_date,origin_id,budget,currency,preferences,is_sample,created_at,updated_at,trip_stops(id,destination_id,position,nights,note),train_legs(id,from_destination,to_destination,travel_date,departs_time,arrives_time,operator,train_number,reservation_status,booking_reference),interrail_passes(pass_type,valid_from,notes),expenses(id,amount,currency,category,spent_on,description,is_estimate),bookings(id,kind,title,reference,notes,file_path,starts_on)";
const V2_SELECT =
  BASE_SELECT +
  ",travellers,saved_routes,stays(id,destination_id,name,kind,url,check_in,check_out,booking_status,notes),itinerary_items(id,destination_id,day,title,starts_at,details,url,source,ref_id)";

const V3_SELECT = V2_SELECT + ",custom_places";
const V4_SELECT = V3_SELECT + ",planning";

/** Schema level detected on first load: 4 = planning (20261204…), 3 = custom places (20261203…), 2 = journey v2 (20261202…), 1 = original. */
let level = 4;
let v2 = true;

const hhmm = (v: string | null) => (v ? v.slice(0, 5) : "");

export async function fetchTrips(sb: SupabaseClient): Promise<Trip[]> {
  const load = (sel: string) => sb.from("trips").select(sel).order("updated_at", { ascending: false }) as unknown as Promise<{ data: unknown; error: { code?: string; message: string } | null }>;
  const missing = (e: { code?: string; message: string } | null) => !!e && (e.code === "42703" || e.code === "PGRST200" || /column|relationship/i.test(e.message));
  let res = await load(level >= 4 ? V4_SELECT : level === 3 ? V3_SELECT : level === 2 ? V2_SELECT : BASE_SELECT);
  if (missing(res.error) && level >= 4) {
    level = 3; // planning migration not applied yet
    res = await load(V3_SELECT);
  }
  if (missing(res.error) && level >= 3) {
    level = 2; // custom-places migration not applied yet
    res = await load(V2_SELECT);
  }
  if (missing(res.error) && level >= 2) {
    level = 1; // journey v2 migration not applied yet – keep working with the original schema
    v2 = false;
    res = await load(BASE_SELECT);
  }
  const { data, error } = res;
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
      expenses: (r.expenses ?? []).map((x) => ({
        id: x.id, amount: Number(x.amount), currency: x.currency, category: x.category, date: x.spent_on, description: x.description, isEstimate: x.is_estimate,
      })),
      bookings: (r.bookings ?? []).map((b) => ({
        id: b.id, kind: b.kind, title: b.title, date: b.starts_on ?? "", reference: b.reference ?? "", notes: b.notes,
        filePath: b.file_path ?? "", fileName: b.file_path ? b.file_path.split("/").pop()!.replace(/^[0-9a-f-]{36}-/, "") : "",
      })),
      travellers: r.travellers ?? 1,
      customPlaces: Array.isArray(r.custom_places) ? r.custom_places : [],
      planning: r.planning && typeof r.planning === "object" ? r.planning : {},
      savedRoutes: Array.isArray(r.saved_routes) ? r.saved_routes : [],
      stays: (r.stays ?? []).filter((x) => x.destination_id).map((x) => ({
        id: x.id, destinationId: x.destination_id!, name: x.name, kind: x.kind, url: x.url ?? "", checkIn: x.check_in ?? "", checkOut: x.check_out ?? "",
        bookingStatus: x.booking_status, notes: x.notes,
      })),
      activities: (r.itinerary_items ?? []).filter((x) => x.destination_id).map((x) => ({
        id: x.id, destinationId: x.destination_id!, date: x.day ?? "", title: x.title, time: x.starts_at ? x.starts_at.slice(0, 5) : "",
        notes: x.details, url: x.url ?? "", source: x.source === "wikidata" ? "wikidata" : "user", refId: x.ref_id ?? "",
      })),
      pass: r.interrail_passes?.[0] ? { type: r.interrail_passes[0].pass_type, validFrom: r.interrail_passes[0].valid_from ?? "", notes: r.interrail_passes[0].notes } : null,
    });
    return parsed.success ? [parsed.data] : [];
  });
}

const tripFields = (t: Trip) => ({
  ...(v2 ? { travellers: t.travellers, saved_routes: t.savedRoutes } : {}),
  ...(level >= 3 ? { custom_places: t.customPlaces } : {}),
  ...(level >= 4 ? { planning: t.planning } : {}),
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
  r = await sb.from("expenses").delete().eq("trip_id", t.id);
  if (r.error) throw r.error;
  if (t.expenses.length) {
    r = await sb.from("expenses").insert(
      t.expenses.map((x) => ({ id: x.id, trip_id: t.id, amount: x.amount, currency: x.currency, category: x.category, spent_on: x.date, description: x.description, is_estimate: x.isEstimate })),
    );
    if (r.error) throw r.error;
  }
  r = await sb.from("bookings").delete().eq("trip_id", t.id);
  if (r.error) throw r.error;
  if (t.bookings.length) {
    r = await sb.from("bookings").insert(
      t.bookings.map((b) => ({ id: b.id, trip_id: t.id, kind: b.kind, title: b.title, reference: b.reference || null, notes: b.notes, file_path: b.filePath || null, starts_on: b.date || null })),
    );
    if (r.error) throw r.error;
  }
  if (v2) {
    r = await sb.from("stays").delete().eq("trip_id", t.id);
    if (r.error) throw r.error;
    if (t.stays.length) {
      r = await sb.from("stays").insert(
        t.stays.map((x) => ({
          id: x.id, trip_id: t.id, destination_id: x.destinationId, provider: "manual", name: x.name, kind: x.kind, url: x.url || null,
          check_in: x.checkIn || null, check_out: x.checkOut || null, booking_status: x.bookingStatus, notes: x.notes, price_status: "unavailable",
        })),
      );
      if (r.error) throw r.error;
    }
    r = await sb.from("itinerary_items").delete().eq("trip_id", t.id);
    if (r.error) throw r.error;
    if (t.activities.length) {
      r = await sb.from("itinerary_items").insert(
        t.activities.map((x) => ({
          id: x.id, trip_id: t.id, destination_id: x.destinationId, day: x.date || null, kind: "activity", title: x.title,
          starts_at: x.time || null, details: x.notes, url: x.url || null, source: x.source, ref_id: x.refId || null,
        })),
      );
      if (r.error) throw r.error;
    }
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
