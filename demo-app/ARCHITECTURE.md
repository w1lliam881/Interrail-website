# On The Rail – Ultimate demo: architecture

A **separate, self-contained showcase demo** of the full On The Rail vision. It is not connected to the
production site (no Supabase, no accounts, no paid services). Everything runs in the browser and is stored in
`localStorage`; the header's **Demo** badge explains this and resets the demo.

Run: `npm install && npm run dev` (port 3100). Build: `npm run build`. Typecheck: `npm run lint`.
Deploy as its own Vercel project with **Root Directory = `demo-app`** (photos are copied from `../public/images`
at build time by `scripts/sync-assets.cjs`).

## Sections (main navigation)
| Section | Routes |
|---|---|
| Home – editorial dashboard | `/` |
| Explore – feed / grid / map, Hidden Gems, stories, wishlist, Surprise me | `/explore`, `/explore/wishlist`, `/destinations/[id]`, `/gems/[id]`, `/stories/[id]`, `/journeys/[id]`, `/place` |
| Plan a Trip – trip builder | `/plan` → `/trips/[id]` |
| My Trips – overview, trip workspace, group trips, passport | `/trips`, `/trips/[id]?tab=…`, `/trips/passport` |
| Travel Hub – transport, stays, activities, demo booking flows | `/hub`, `/hub/book/[kind]/[id]` |
| Community – feed, profiles, posts | `/community`, `/community/u/[id]`, `/community/p/[id]` |

**Group messaging exists only inside a group trip** (`/trips/[id]?tab=chat`). There is no Messages section.

## One shared demo database
- **Trips** – `src/features/trips/store.ts` (`useTrips`, `useTrip`, `tripActions`, `getTrip`). A trip is a
  self-contained document (`schema.ts`): route, stays, activities, train details, bookings (Travel Hub demo
  bookings have `demo: true`), journal and – for group trips – `group` (members, roles, ideas & votes, shared
  expenses, settlements, chat). Group rules: `src/features/trips/group.ts`. Seed: `src/features/demo/seed-trips.ts`.
- **User state** – `src/features/demo/store.ts` (`useDemo(selector)`, `demo.*` actions): saved items &
  collections, likes, comments, follows, own posts, notifications, recently viewed, the Home → Plan draft.
- **Content** – `src/features/demo/content/*`: fictional users, Hidden Gems, community posts, travel stories.
  Destinations (245, real data) and photos (Wikimedia Commons, credited) come from the main site.
- **Items** – anything shareable is an `ItemRef` (`{ kind: "destination" | "gem" | "post" | "story", id }`, key
  `"gem:vintgar-gorge"`). `resolveItem()` (features/demo/items.ts) gives one display shape for all of them.
- **Add to trip** – one rule in `src/features/demo/add-to-trip.ts`.
- **Shared UI actions** – `src/components/actions/item-actions.tsx`: `SaveButton`, `CollectionPicker`,
  `LikeButton`, `AddToTripButton/Dialog`, `SendToGroupButton/Dialog`, `ShareButton/Dialog`.
- **Derived** – passport & achievements (`src/features/passport/achievements.ts`), gems along a route
  (`src/features/explore/along-route.ts`), trip status (`src/features/trips/export.ts`), route & dates
  (`src/features/trips/route.ts`, `dates.ts`), rail times (`src/features/rail/*`, indicative).
- **Reset** – `resetDemo()` in `src/features/demo/reset.ts` clears every `otr.*` key and reloads the seed.

## Honesty
Rail times are indicative (curated network) and labelled; anything else is estimated. People, posts, prices,
departures and bookings are **fictional demo data** and labelled "Demo". Nothing is booked or paid.

## Copy (Swedish + English)
Existing strings: `src/i18n/sv.ts` / `en.ts` (`useI18n().t`). New features keep their strings next to their code
with `defineCopy({ sv, en })` + `useCopy()` (`src/i18n/copy.ts`). Content uses `{ sv, en }` objects.

## Design
Light "European travel editorial": ivory page (`bg-deep`), paper panels (`bg-paper`), deep forest headings and
primary buttons (`text-night`, `bg-night`), terracotta actions (`bg-rail`, `text-signal`), muted blue (`alpine`),
dark bands (`bg-pine`), photo overlays (`from-shade`). Playfair Display headlines, IBM Plex Sans/Mono.
Tokens in `src/app/globals.css`. Small metadata labels use the `.meta` class.
