-- Planning settings per trip (round trip, budget estimate assumptions, pass purchase) as one jsonb document.
-- Safe to run more than once.
alter table public.trips add column if not exists planning jsonb not null default '{}'::jsonb;
grant update (planning) on public.trips to authenticated;
