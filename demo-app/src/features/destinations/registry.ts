import { countryNames, destinationById, type Destination } from "./data";

/** A place picked through free search (not in our curated catalogue). Stored with the trip. */
export type CustomPlace = { id: string; name: string; country: string; cc: string; lat: number; lon: number };

/** Makes custom places resolvable everywhere (route, map, itinerary) without changing the curated list. */
export function registerPlaces(places: CustomPlace[]) {
  for (const p of places) {
    if (destinationById[p.id] && !destinationById[p.id].custom) continue;
    const country = countryNames[p.cc] ?? { sv: p.country, en: p.country };
    destinationById[p.id] = {
      id: p.id, name: { sv: p.name, en: p.name }, country, cc: p.cc, region: "custom",
      lat: p.lat, lon: p.lon, tags: [], population: null, custom: true,
    } satisfies Destination;
  }
}
