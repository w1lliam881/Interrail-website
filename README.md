# On The Rail

Interrail trip planner (Next.js App Router, Tailwind, MapLibre, Supabase).

## Run locally

```bash
npm install
npm run dev
```

Without Supabase environment variables the app runs in **local mode**: trips are stored in the browser.

## Enable accounts (Supabase free tier)

1. Create a project on the Supabase **Free** plan (no card needed; do not enable add-ons).
2. Run `supabase/migrations/20261130000001_initial_schema.sql` in the SQL editor (or `supabase db push`).
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon/publishable key.
4. In Authentication → URL configuration, add `<your-site>/auth/callback` as a redirect URL.

Free-tier limits to keep an eye on: database size, storage, monthly active users and the built-in
email sender's low hourly limit (fine for testing; a custom SMTP is only needed at launch).

## Data sources and trust

| Data | Source | Status shown in the app |
|---|---|---|
| Destinations (names, coordinates, population, notable places, official site, Wikivoyage link) | Wikidata (CC0) | – |
| Destination summaries | Wikipedia (CC BY-SA 4.0, attributed on each page) | – |
| Photos | Wikimedia Commons, reviewed manually, self-hosted with credits (`/credits`) | – |
| Train times between places | Curated network in `src/features/rail/network.ts` | **Indicative** (not timetable-verified) |
| Pairs without network data | Geographic estimate | **Estimated** |
| Train details entered by the user | User | **From you** |
| Map tiles | OpenFreeMap · © OpenStreetMap contributors | Lines are **schematic** |

Accommodation, rail and activity links (Booking.com, Airbnb, national operators, Seat61, Wikivoyage,
Google Maps) are plain links – no prices, availability or timetables are fetched or shown.

Rebuild the destination dataset (build-time only, no runtime API calls):

```bash
NODE_USE_ENV_PROXY=1 node scripts/destinations/build.mjs   # fetch from Wikipedia/Wikidata (resumable)
node scripts/destinations/compile.mjs                      # core.json, details.json, public/data, SQL seed
```
