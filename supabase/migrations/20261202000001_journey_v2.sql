-- On The Rail 2.0: additive only (no data is changed or removed).
alter table public.trips
  add column if not exists travellers integer not null default 1 check (travellers between 1 and 20),
  add column if not exists saved_routes jsonb not null default '[]'::jsonb;

grant update (travellers, saved_routes) on public.trips to authenticated;

-- Stays and activities are attached to a destination (so they survive reordering of stops).
alter table public.stays add column if not exists destination_id text references public.destinations (id);
alter table public.itinerary_items
  add column if not exists destination_id text references public.destinations (id),
  add column if not exists url text check (char_length(url) <= 500),
  add column if not exists source text not null default 'user',
  add column if not exists ref_id text;

-- New destinations used by the expanded catalogue (reference data, public read).
-- Rows are upserted by scripts/destinations/seed.sql (generated from the catalogue).
