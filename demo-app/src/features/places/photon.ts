"use client";

/**
 * Search any city, town or village in Europe via Photon (komoot, OpenStreetMap data, ODbL).
 * Free public service without a key: fair use only, no guarantees – so we debounce, cache and
 * only search when the user types. Replaceable: the rest of the app only sees `Place`.
 */
export type Place = { id: string; name: string; country: string; cc: string; region?: string; lat: number; lon: number; kind: string };

const ENDPOINT = "https://photon.komoot.io/api/";
const cache = new Map<string, Place[]>();
const EUROPE_BBOX = "-25,34,45,72";

export async function searchPlaces(q: string, lang: "sv" | "en", signal?: AbortSignal): Promise<Place[]> {
  const query = q.trim();
  if (query.length < 2) return [];
  const key = `${lang}:${query.toLowerCase()}`;
  if (cache.has(key)) return cache.get(key)!;
  const params = new URLSearchParams({ q: query, limit: "8", lang: lang === "sv" ? "default" : "en", bbox: EUROPE_BBOX });
  for (const t of ["place:city", "place:town", "place:village", "place:hamlet"]) params.append("osm_tag", t);
  const res = await fetch(`${ENDPOINT}?${params}`, { signal });
  if (!res.ok) throw new Error(`photon ${res.status}`);
  const json = (await res.json()) as {
    features?: { properties: Record<string, string | number | undefined>; geometry: { coordinates: [number, number] } }[];
  };
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const f of json.features ?? []) {
    const p = f.properties;
    const name = String(p.name ?? "");
    const cc = String(p.countrycode ?? "").toUpperCase();
    const [lon, lat] = f.geometry?.coordinates ?? [];
    if (!name || !cc || typeof lat !== "number" || typeof lon !== "number") continue;
    const id = `osm:${String(p.osm_type ?? "N")}${p.osm_id}`;
    // OSM often has both a node and a boundary for one town; keep the first of each name+region.
    const label = `${name}|${p.state ?? ""}|${cc}`;
    if (seen.has(id) || seen.has(label)) continue;
    seen.add(id);
    seen.add(label);
    out.push({ id, name, country: String(p.country ?? cc), cc, region: p.state ? String(p.state) : undefined, lat, lon, kind: String(p.osm_value ?? "place") });
  }
  cache.set(key, out);
  return out;
}

export const photonAttribution = "Photon · © OpenStreetMap";
