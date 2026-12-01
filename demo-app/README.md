# On The Rail – Ultimate demo

**Your journey. Your people. Your Europe.**

A complete, interactive showcase of the On The Rail product vision: discovery (Explore feed/grid/map, Hidden
Gems, stories, wishlist), trip planning, My Trips with group trips (voting, shared budget, group chat), Travel Hub
with simulated booking flows, Community, travel passport and achievements – in Swedish and English.

> **This is a demo for showing, not for real use.** It is a separate project from the live site
> (interrail-website.vercel.app) and is not connected to it: no accounts, no database, no payments, no paid
> APIs. People, posts, prices, departures and bookings are fictional and labelled as such. Everything a visitor
> does is stored only in their own browser and can be reset from the **Demo** badge in the header.

## Run locally
```bash
cd demo-app
npm install
npm run dev        # http://localhost:3100
```
`npm run build && npm run start` for a production build, `npm run lint` for a typecheck.

## Deploy (separate from the live site)
Create a **new** Vercel project from the same repository and set **Root Directory = `demo-app`**. Do not attach
it to the production project or domain. Photos are shared with the main site: `scripts/sync-assets.cjs` copies
`../public/images` into the demo at build time (no duplicate images in git).

## Free stack only
Next.js, React, TypeScript, Tailwind CSS, framer-motion, lucide-react, MapLibre GL with OpenFreeMap tiles
(© OpenStreetMap contributors), Wikimedia Commons photos (credited on `/credits`), Wikidata/Wikipedia destination
data, Photon (komoot) for free place search, `localStorage` for persistence. No API keys needed.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for how the shared demo data model connects every section.
