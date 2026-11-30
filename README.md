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

## Data sources

- Map tiles: OpenFreeMap (free, no key) · map data © OpenStreetMap contributors.
- Photos: Wikimedia Commons, self-hosted with credits (see `/credits`).
