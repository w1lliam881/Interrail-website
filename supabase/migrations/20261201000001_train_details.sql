-- Phase 4: user-entered train details are keyed by the places they connect (so they survive reordering),
-- and store local departure/arrival times as entered from the user's booking.
alter table public.train_legs
  add column if not exists from_destination text references public.destinations (id),
  add column if not exists to_destination text references public.destinations (id),
  add column if not exists departs_time time,
  add column if not exists arrives_time time,
  add column if not exists reservation_status text check (reservation_status in ('booked', 'not_needed', 'todo')),
  add column if not exists booking_reference text check (char_length(booking_reference) <= 60);

-- One pass record per trip (replaced on save).
create index if not exists interrail_passes_trip_idx on public.interrail_passes (trip_id);
