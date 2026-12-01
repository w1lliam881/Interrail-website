-- Places found via free search (OpenStreetMap / Photon) can be part of a trip.
-- Stops may now reference either a curated destination id or an OpenStreetMap id ("osm:N123").
alter table public.trips add column if not exists custom_places jsonb not null default '[]'::jsonb;
grant update (custom_places) on public.trips to authenticated;

alter table public.trip_stops drop constraint if exists trip_stops_destination_id_fkey;
alter table public.stays drop constraint if exists stays_destination_id_fkey;
alter table public.itinerary_items drop constraint if exists itinerary_items_destination_id_fkey;
alter table public.train_legs drop constraint if exists train_legs_from_destination_fkey;
alter table public.train_legs drop constraint if exists train_legs_to_destination_fkey;

do $$ begin
  alter table public.trip_stops add constraint trip_stops_destination_format
    check (destination_id ~ '^([a-z0-9-]+|osm:[NWR][0-9]+)$');
exception when duplicate_object then null; end $$;
