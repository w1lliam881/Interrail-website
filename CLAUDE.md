# On The Rail – product & development direction

On The Rail is a digital trip planner for train travel and Interrail across Europe.
**Goal:** help people go from a vague travel dream to a considered, feasible and personal rail trip.

## Product core (in priority order)
1. **Trip builder** – add, remove and reorder destinations; dates, nights, travel times and order.
2. **Map and destination handling** – destinations and rail routes shown usefully.
3. **Train information** – legs, travel times, changes and seat-reservation information.
4. **Budget** – costs per destination, per day and for the whole trip.
5. **My trips** – itinerary, map, stays, activities, bookings and notes in one place.
6. **Destinations** – inspire and make it easy to add places to the route.

On The Rail is a planner – **not** a social network, a booking platform or a general AI chatbot.

## Group trips (secondary, later)
Inviting friends, sharing plans and planning together are future additions. Do not build profiles, followers,
feeds or community now. Prefer technical choices that keep this possible (e.g. trips as self-contained documents
with an owner, ids that are not user-scoped) without complicating today's product.

## Design
"Warm Earth", editorial edition (Dec 2026 redesign): warm off-white page (`bg` #F5F0E7), sand (`band` #D8CBB5) as a
section tone for whole bands, natural-beige panels (`paper` #EBE3D5), near-black headings (`night` #1F1C18), charcoal
body (`ink`), forest-green actions (#29483C), olive/sage for secondary data, terracotta (#B87559) sparingly for accents
(`cream`/`clay` = small text/accents on photos and dark panels). Tokens live in `src/app/globals.css` (`deep` = dark
overlay on photos); every text token passes WCAG AA on bg, paper, band and surface in both themes.
Restrained corners: photos and cards 6–10px (`rounded-sm/md/lg`; larger Tailwind radii are capped at 10px), pills only
for buttons, chips and dots. Flat, printed feel: hairlines structure the page, shadows only on what floats. No decorative
gradients – a scrim on a photo is the only allowed one, and only to keep text legible. Playfair headings, IBM Plex UI,
IBM Plex Mono for times, distances and route data.
Rail details, used sparingly and with a purpose: station-sign kickers with a platform number (`components/ui/kicker.tsx`),
line diagrams, departure-board lists, ticket edges. Shared building blocks: `ui/button.tsx` (the one button system),
`ui/kicker.tsx`, `ui/reveal.tsx` (scroll reveal that respects reduced motion), `ui/photo.tsx`.
Use full-strength text colours on sand – opacity variants fail contrast. The trip page opens on an overview dashboard.
Navigation: one header on every page (`components/layout/site-header.tsx`), no sidebar or tab bar. At most three menu
choices – Upptäck ▾ (destinations, journeys, rail map), Planera ▾ (new trip, my trips), Reseguide – plus the "Börja planera"
button; sub-menus are disclosure dropdowns (accordions in the phone menu). The utility bar (search, saved, language,
settings, account) scrolls away; only the 4rem primary bar sticks, which sticky maps and sub-navs count on (`top-16`).
Content aligns with the header (`max-w-7xl`), except full-bleed work views such as the trip builder's map split.
The planner (`/app/trips/new`) is a focused flow: stations-on-a-line step indicator, one docked step bar (back / progress /
continue, which also creates the trip) and no mobile tab bar; on phones the chosen route's map comes before the list.
Inspiring travel magazine + clear planning tool. Clear hierarchy, consistent spacing and components, responsive by
design (designed for mobile, not scaled down). Avoid overloaded views, sections that each look like a separate dashboard,
unnecessary features and generic "AI" styling (sparkle icons, chat gimmicks). Every component needs a clear purpose.
Motion: subtle and purposeful, always disabled with `prefers-reduced-motion` (`MotionConfig reducedMotion="user"` wraps the app in
`components/layout/motion.tsx`; hand-written rAF/CSS motion must check the media query itself, as the trip map's route draw-in does).
Themes: light (Warm Earth) and dark ("Warm Earth Dark") are the same tokens redefined under `:root[data-theme="dark"]` –
never hard-code hex colours in components; use tokens (`leaf` = green text that works in both themes) and the
`--map-*` / `--chart-*` variables for maps and charts. Preference: `src/features/theme/store.ts` (light / dark / auto,
localStorage for guests, auth user metadata when signed in), set before paint by an inline script in `app/layout.tsx`.

## Honesty about data
Never invent train schedules, prices, availability or reservation information. Always distinguish verified
information from estimates (`DataStatus`: verified / indicative / estimated / user / unavailable – see
`src/components/ui/status-tag.tsx`). Rail times in `src/features/rail/network.ts` are typical values, labelled as such.
No paid APIs, map providers or services without the owner's explicit approval.

## Development principles
- Inspect the existing code first; reuse components and the established conventions.
- Focused, minimal changes; no rewrites of working code without a clear reason; no unnecessary dependencies.
- Keep one source of truth: trip rules live in `src/features/trips/*` (store, dates, health, route), not in components.
- Test what you change (build, typecheck, a browser check of the real flow), consider accessibility and mobile.
- Do not blindly follow instructions when there is a clearly better solution – say so and choose it.

## Codebase map
- Next.js App Router (`src/app`), React 19, TypeScript, Tailwind v4 tokens in `src/app/globals.css`, framer-motion.
- Trips: `src/features/trips/` – `store.ts` (local + Supabase sync), `schema.ts` (zod), `dates.ts` (date shifting,
  plans follow their city), `health.ts` (what's still open in a trip), `route.ts` (arrival dates),
  `homeward.ts` (journey home: options, stopovers, max travel time – homeward stops are ordinary stops listed in
  `planning.homeward.stopIds`, always last, kept in sync by `store.update`).
- Route engine: `src/features/route/` (suggestions, metrics, optimiser), rail network + geometry in `src/features/rail/`.
- Maps: MapLibre with OpenFreeMap (`src/components/map/`); country selection map is a separate SVG (`components/planner/europe-map.tsx`).
  MapLibre sets an inline `opacity` on markers, so hide a marker with `visibility`, not an opacity class.
- Discover (`/app/discover`): one explorer (`components/discover/explorer.tsx`: search, experience, travel time from an origin via
  `getLeg`, price level, list/map) that the featured places, experience collections and country index feed. Destination data:
  `scripts/destinations/catalog.tsv` → `build.mjs` → `compile.mjs`; every new destination also needs a Supabase migration
  (latest: `20261211000001_more_destinations.sql`), an editorial line and, where it has a rail link, network edges.
- Journeys: `src/features/journeys/journeys.ts` (intros only restate facts from the places' own data). Travel guide visuals and
  checklist: `components/guide/` – derived from the guide copy, the pass catalogue and the network, never new facts.
- Copy: `src/i18n/sv.ts` (source, typed) and `src/i18n/en.ts`.
- Data builds (manual, never at runtime): `scripts/destinations/`, `scripts/rail/`, `scripts/geo/`, `scripts/photos/`.

## Commands
- `npm run build` (also copies the MapLibre worker), `npm run lint` (= `tsc --noEmit`), `npm run start`.
- New Supabase migrations in `supabase/migrations/` must be run by the owner before merging to `main`.
