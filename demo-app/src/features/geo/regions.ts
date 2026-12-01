import type { Destination } from "@/features/destinations/data";

/**
 * Travel regions for the "Where do you want to go?" map. A region is a shortcut that selects its core
 * countries. Some regions are about part of a country (the Riviera, the Adriatic coast, the Alps): their
 * `focus` keeps the planner to the relevant places in the countries the region brought in, and `extra`
 * lets in matching places from neighbouring countries (e.g. Alpine towns in Germany or Italy) without
 * selecting those whole countries.
 */
export type TravelRegion = {
  id: string;
  name: { sv: string; en: string };
  blurb: { sv: string; en: string };
  countries: string[];
  focus?: (d: Destination) => boolean;
  extra?: (d: Destination) => boolean;
};

const mediterraneanCoast = (d: Destination) => d.tags.includes("coast") && d.lat < 46 && !(d.lat > 42.4 && d.lon < 0) && d.cc !== "PT";
const rivieraIds = new Set(["nice", "menton", "marseille", "sanremo", "genoa", "cinqueterre", "arles", "avignon", "nimes", "montpellier"]);
const adriaticIds = new Set(["venice", "trieste", "rimini", "ravenna", "bari", "lecce", "padua"]);

export const travelRegions: TravelRegion[] = [
  { id: "iberia", name: { sv: "Iberiska halvön", en: "Iberian Peninsula" }, blurb: { sv: "Spanien och Portugal", en: "Spain and Portugal" }, countries: ["ES", "PT"] },
  {
    id: "mediterranean", name: { sv: "Medelhavet", en: "Mediterranean" }, blurb: { sv: "Kuststäder från Spanien till Grekland", en: "Coastal towns from Spain to Greece" },
    countries: ["ES", "FR", "IT", "HR", "GR"], focus: mediterraneanCoast,
  },
  {
    id: "riviera", name: { sv: "Rivieran", en: "French Riviera" }, blurb: { sv: "Provence, Côte d’Azur och Liguriens kust", en: "Provence, the Côte d’Azur and the Ligurian coast" },
    countries: ["FR"], focus: (d) => rivieraIds.has(d.id), extra: (d) => rivieraIds.has(d.id),
  },
  {
    id: "alps", name: { sv: "Alperna", en: "The Alps" }, blurb: { sv: "Schweiz, Österrike, Slovenien – och alpstäderna runt om", en: "Switzerland, Austria, Slovenia – and the Alpine towns around them" },
    countries: ["CH", "AT"], extra: (d) => d.region === "alps",
  },
  {
    id: "adriatic", name: { sv: "Adriatiska kusten", en: "Adriatic Coast" }, blurb: { sv: "Kroatien, Slovenien och Italiens östkust", en: "Croatia, Slovenia and Italy’s east coast" },
    countries: ["HR", "SI"], extra: (d) => adriaticIds.has(d.id),
  },
  { id: "balkans", name: { sv: "Balkan", en: "The Balkans" }, blurb: { sv: "Från Ljubljana till Aten", en: "From Ljubljana to Athens" }, countries: ["SI", "HR", "BA", "RS", "MK", "BG", "GR"] },
  { id: "central", name: { sv: "Centraleuropa", en: "Central Europe" }, blurb: { sv: "Tyskland, Tjeckien, Österrike och grannarna", en: "Germany, Czechia, Austria and neighbours" }, countries: ["DE", "CZ", "AT", "SK", "HU"] },
  { id: "western", name: { sv: "Västeuropa", en: "Western Europe" }, blurb: { sv: "Frankrike och Benelux", en: "France and the Benelux" }, countries: ["FR", "BE", "NL", "LU"] },
  { id: "eastern", name: { sv: "Östeuropa", en: "Eastern Europe" }, blurb: { sv: "Polen, Baltikum och Rumänien", en: "Poland, the Baltics and Romania" }, countries: ["PL", "LT", "LV", "EE", "RO"] },
  { id: "scandinavia", name: { sv: "Skandinavien", en: "Scandinavia" }, blurb: { sv: "Sverige, Norge, Danmark och Finland", en: "Sweden, Norway, Denmark and Finland" }, countries: ["SE", "NO", "DK", "FI"] },
  { id: "british", name: { sv: "Brittiska öarna", en: "British Isles" }, blurb: { sv: "Storbritannien och Irland", en: "Great Britain and Ireland" }, countries: ["GB", "IE"] },
];

export const regionById: Record<string, TravelRegion> = Object.fromEntries(travelRegions.map((r) => [r.id, r]));

export type GeoSelection = { countries: string[]; regions: string[] };

/** Countries effectively selected: individual picks plus every active region's countries. */
export function effectiveCountries(sel: GeoSelection): string[] {
  const s = new Set(sel.countries);
  for (const id of sel.regions) regionById[id]?.countries.forEach((c) => s.add(c));
  return [...s];
}

/**
 * Whether a destination belongs to the selection. Individually picked countries allow all their places;
 * a region allows its countries' places (limited to its focus, if any) plus its `extra` places.
 * An empty selection allows everything.
 */
export function inSelection(d: Destination, sel: GeoSelection): boolean {
  if (!sel.countries.length && !sel.regions.length) return true;
  if (sel.countries.includes(d.cc)) return true;
  for (const id of sel.regions) {
    const r = regionById[id];
    if (!r) continue;
    if (r.countries.includes(d.cc) && (!r.focus || r.focus(d))) return true;
    if (r.extra?.(d)) return true;
  }
  return false;
}

/** Toggling a country never leaves a contradictory state: deselecting a country that came from a region
 *  dissolves that region into its remaining countries as individual picks. */
export function toggleCountry(sel: GeoSelection, cc: string): GeoSelection {
  const on = effectiveCountries(sel).includes(cc);
  if (!on) return { ...sel, countries: [...sel.countries, cc] };
  const keepRegions: string[] = [];
  const picks = new Set(sel.countries.filter((c) => c !== cc));
  for (const id of sel.regions) {
    const r = regionById[id];
    if (r?.countries.includes(cc)) r.countries.filter((c) => c !== cc).forEach((c) => picks.add(c));
    else keepRegions.push(id);
  }
  return { countries: [...picks], regions: keepRegions };
}

export function toggleRegion(sel: GeoSelection, id: string): GeoSelection {
  if (sel.regions.includes(id)) {
    const rest = sel.regions.filter((r) => r !== id);
    const stillCovered = new Set(rest.flatMap((r) => regionById[r]?.countries ?? []));
    // Countries picked individually stay; the region's own countries go unless another region holds them.
    return { regions: rest, countries: sel.countries.filter((c) => !regionById[id].countries.includes(c) || stillCovered.has(c)) };
  }
  const r = regionById[id];
  // Individual picks that the region now covers are folded into it – no duplicates.
  return { regions: [...sel.regions, id], countries: sel.countries.filter((c) => !r.countries.includes(c)) };
}
