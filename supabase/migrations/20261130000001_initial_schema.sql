-- On The Rail – initial schema (Phase 3).
-- All user data is protected by Row Level Security. Tables for later phases (trains, bookings,
-- accommodation, payments, AI) are created now so features can be added without schema rewrites.


-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  locale text not null default 'sv' check (locale in ('sv', 'en')),
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, locale)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'locale', 'sv'))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Lets a signed-in user delete their own account and all owned data (cascades).
create or replace function public.delete_own_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from storage.objects where bucket_id = 'documents' and owner = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

-- ---------------------------------------------------------------------------
-- Destination reference data (public read)
-- ---------------------------------------------------------------------------
create table public.destinations (
  id text primary key,
  name_sv text not null,
  name_en text not null,
  country text not null,
  lat double precision not null,
  lon double precision not null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Trips and stops
-- ---------------------------------------------------------------------------
create table public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  start_date date not null,
  origin_id text not null references public.destinations (id),
  budget numeric(12, 2) not null default 0 check (budget >= 0),
  currency text not null default 'SEK' check (currency in ('SEK', 'EUR', 'NOK', 'DKK', 'GBP', 'USD')),
  preferences text[] not null default '{}',
  is_sample boolean not null default false,
  unlocked boolean not null default false, -- set only by the server after a verified payment (Phase 6)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index trips_user_id_idx on public.trips (user_id, updated_at desc);

create table public.trip_stops (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  destination_id text not null references public.destinations (id),
  position integer not null check (position >= 0),
  nights integer not null default 2 check (nights between 0 and 30),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index trip_stops_trip_idx on public.trip_stops (trip_id, position);

-- ---------------------------------------------------------------------------
-- Travel data for later phases
-- ---------------------------------------------------------------------------
create type public.data_status as enum ('confirmed', 'estimated', 'unavailable');

create table public.train_legs (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  from_stop_id uuid references public.trip_stops (id) on delete set null,
  to_stop_id uuid references public.trip_stops (id) on delete set null,
  travel_date date,
  departs_at timestamptz,
  arrives_at timestamptz,
  operator text,
  train_number text,
  reservation_required boolean,
  reservation_note text,
  booking_url text,
  source text not null default 'manual', -- 'manual' or a RailProvider id
  status public.data_status not null default 'estimated',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index train_legs_trip_idx on public.train_legs (trip_id, travel_date);

create table public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  stop_id uuid references public.trip_stops (id) on delete cascade,
  day date,
  kind text not null default 'activity' check (kind in ('activity', 'note', 'meal', 'transport', 'other')),
  title text not null check (char_length(title) between 1 and 200),
  details text not null default '',
  starts_at time,
  confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index itinerary_items_trip_idx on public.itinerary_items (trip_id, day);

-- Accommodation saved to a trip. Provider-agnostic: 'manual', 'link', or an approved partner id.
create table public.stays (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  stop_id uuid references public.trip_stops (id) on delete set null,
  provider text not null default 'manual',
  external_id text,
  kind text not null default 'hostel' check (kind in ('hostel', 'hotel', 'apartment', 'budget', 'other')),
  name text not null check (char_length(name) between 1 and 200),
  url text,
  photo_url text,
  lat double precision,
  lon double precision,
  check_in date,
  check_out date,
  price_amount numeric(12, 2),
  price_currency text,
  price_status public.data_status not null default 'estimated',
  booking_status text not null default 'saved' check (booking_status in ('saved', 'booked', 'cancelled')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (trip_id, provider, external_id)
);
create index stays_trip_idx on public.stays (trip_id, check_in);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null,
  category text not null check (category in ('transport', 'accommodation', 'food', 'activities', 'other')),
  spent_on date not null default current_date,
  description text not null default '',
  is_estimate boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index expenses_trip_idx on public.expenses (trip_id, spent_on);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('train', 'accommodation', 'activity', 'pass', 'other')),
  title text not null check (char_length(title) between 1 and 200),
  reference text,
  notes text not null default '',
  file_path text, -- object path in the private 'documents' bucket: <user_id>/<trip_id>/<file>
  starts_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_trip_idx on public.bookings (trip_id, starts_on);

create table public.interrail_passes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trip_id uuid references public.trips (id) on delete set null,
  pass_type text not null check (char_length(pass_type) <= 100),
  travel_days integer check (travel_days between 1 and 31),
  valid_from date,
  valid_to date,
  activated_on date,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index interrail_passes_user_idx on public.interrail_passes (user_id);

-- Written only by the server (service role) from verified Stripe webhooks (Phase 6).
create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  trip_id uuid references public.trips (id) on delete set null,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text unique,
  amount numeric(12, 2) not null,
  currency text not null,
  status text not null check (status in ('pending', 'paid', 'refunded', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index purchases_user_idx on public.purchases (user_id);

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trip_id uuid references public.trips (id) on delete cascade,
  title text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ai_conversations_user_idx on public.ai_conversations (user_id, updated_at desc);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'tool')),
  content jsonb not null,
  created_at timestamptz not null default now()
);
create index ai_messages_conversation_idx on public.ai_messages (conversation_id, created_at);

-- Written only by the server (service role) to enforce AI usage limits (Phase 5).
create table public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  requests integer not null default 0,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  unique (user_id, day)
);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['profiles','trips','trip_stops','train_legs','itinerary_items','stays','expenses','bookings','interrail_passes','purchases','ai_conversations'] loop
    execute format('create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.destinations enable row level security;
alter table public.purchases enable row level security;
alter table public.ai_usage enable row level security;

create policy "profiles: own row" on public.profiles
  for all to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "destinations: public read" on public.destinations
  for select to anon, authenticated using (true);

create policy "purchases: read own" on public.purchases
  for select to authenticated using (user_id = auth.uid());

create policy "ai_usage: read own" on public.ai_usage
  for select to authenticated using (user_id = auth.uid());

create policy "trips: own rows" on public.trips
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
alter table public.trips enable row level security;

-- Users may not change the unlock flag or ownership themselves.
revoke update on public.trips from authenticated, anon;
grant update (name, start_date, origin_id, budget, currency, preferences, is_sample) on public.trips to authenticated;

-- Child tables: owned rows inside a trip the user owns.
do $$
declare t text;
begin
  foreach t in array array['trip_stops','train_legs','itinerary_items','stays','expenses','bookings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy "%s: own rows in own trips" on public.%I for all to authenticated
      using (user_id = auth.uid())
      with check (user_id = auth.uid() and exists (select 1 from public.trips tr where tr.id = trip_id and tr.user_id = auth.uid()))$p$, t, t);
  end loop;
end $$;

alter table public.interrail_passes enable row level security;
create policy "interrail_passes: own rows" on public.interrail_passes
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table public.ai_conversations enable row level security;
create policy "ai_conversations: own rows" on public.ai_conversations
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table public.ai_messages enable row level security;
create policy "ai_messages: read own" on public.ai_messages
  for select to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Storage: private bucket for booking documents, one folder per user.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

create policy "documents: own folder read" on storage.objects
  for select to authenticated using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "documents: own folder insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "documents: own folder update" on storage.objects
  for update to authenticated using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "documents: own folder delete" on storage.objects
  for delete to authenticated using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- Seed: destination reference data (mirrors src/features/destinations/data.ts)
-- ---------------------------------------------------------------------------
insert into public.destinations (id, name_sv, name_en, country, lat, lon, tags) values
  ('stockholm', 'Stockholm', 'Stockholm', 'Sweden', 59.33, 18.059, '{city,culture,coast}'),
  ('copenhagen', 'Köpenhamn', 'Copenhagen', 'Denmark', 55.673, 12.565, '{city,food,culture}'),
  ('hamburg', 'Hamburg', 'Hamburg', 'Germany', 53.553, 10.007, '{city,nightlife}'),
  ('berlin', 'Berlin', 'Berlin', 'Germany', 52.525, 13.369, '{city,nightlife,culture}'),
  ('amsterdam', 'Amsterdam', 'Amsterdam', 'Netherlands', 52.379, 4.9, '{city,culture}'),
  ('bruges', 'Brygge', 'Bruges', 'Belgium', 51.197, 3.217, '{culture}'),
  ('paris', 'Paris', 'Paris', 'France', 48.853, 2.349, '{city,culture,food}'),
  ('lyon', 'Lyon', 'Lyon', 'France', 45.76, 4.836, '{food,culture}'),
  ('nice', 'Nice', 'Nice', 'France', 43.704, 7.262, '{coast}'),
  ('barcelona', 'Barcelona', 'Barcelona', 'Spain', 41.387, 2.17, '{city,coast,nightlife}'),
  ('seville', 'Sevilla', 'Seville', 'Spain', 37.389, -5.984, '{culture,food}'),
  ('lisbon', 'Lissabon', 'Lisbon', 'Portugal', 38.722, -9.139, '{city,coast,food}'),
  ('porto', 'Porto', 'Porto', 'Portugal', 41.15, -8.611, '{city,food}'),
  ('lauterbrunnen', 'Lauterbrunnen', 'Lauterbrunnen', 'Switzerland', 46.593, 7.909, '{mountains}'),
  ('lucerne', 'Luzern', 'Lucerne', 'Switzerland', 47.05, 8.309, '{mountains,culture}'),
  ('munich', 'München', 'Munich', 'Germany', 48.14, 11.558, '{city,food}'),
  ('salzburg', 'Salzburg', 'Salzburg', 'Austria', 47.8, 13.045, '{culture,mountains}'),
  ('hallstatt', 'Hallstatt', 'Hallstatt', 'Austria', 47.562, 13.649, '{mountains}'),
  ('vienna', 'Wien', 'Vienna', 'Austria', 48.208, 16.373, '{city,culture}'),
  ('prague', 'Prag', 'Prague', 'Czechia', 50.083, 14.42, '{city,culture,nightlife}'),
  ('krakow', 'Kraków', 'Kraków', 'Poland', 50.064, 19.945, '{culture,nightlife}'),
  ('budapest', 'Budapest', 'Budapest', 'Hungary', 47.498, 19.04, '{city,nightlife,culture}'),
  ('ljubljana', 'Ljubljana', 'Ljubljana', 'Slovenia', 46.056, 14.506, '{culture}'),
  ('zagreb', 'Zagreb', 'Zagreb', 'Croatia', 45.815, 15.982, '{city,culture}'),
  ('split', 'Split', 'Split', 'Croatia', 43.508, 16.44, '{coast}'),
  ('venice', 'Venedig', 'Venice', 'Italy', 45.438, 12.336, '{culture,coast}'),
  ('florence', 'Florens', 'Florence', 'Italy', 43.769, 11.256, '{culture,food}'),
  ('cinqueterre', 'Cinque Terre', 'Cinque Terre', 'Italy', 44.107, 9.729, '{coast}'),
  ('rome', 'Rom', 'Rome', 'Italy', 41.902, 12.496, '{city,culture,food}'),
  ('naples', 'Neapel', 'Naples', 'Italy', 40.852, 14.268, '{food,coast}')
on conflict (id) do nothing;
