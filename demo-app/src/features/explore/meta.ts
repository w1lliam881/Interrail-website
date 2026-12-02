/**
 * Editorial rules of thumb about destinations, used by Explore, destination pages and Surprise me.
 * None of this is measured data: best months, stay length and price level are rule-based estimates and
 * are always labelled as such in the UI (StatusTag "estimated").
 */
import type { Destination, Tag } from "@/features/destinations/data";
import { photos } from "@/features/destinations/photos";
import type { Gem, GemCategory } from "@/features/demo/types";

export const hasPhoto = (id: string) => !!photos[id];

/** 1 = budget-friendly · 2 = moderate · 3 = pricey · 4 = expensive (typical traveller costs, rough). */
export type PriceLevel = 1 | 2 | 3 | 4;
const PRICE: Record<string, PriceLevel> = {
  CH: 4, NO: 4, IS: 4, DK: 4, LU: 4,
  SE: 3, FI: 3, FR: 3, DE: 3, NL: 3, BE: 3, AT: 3, IT: 3, GB: 3, IE: 3, MC: 4, LI: 4,
  ES: 2, PT: 2, GR: 2, SI: 2, HR: 2, CZ: 2, EE: 2, SK: 2, LV: 2, LT: 2, MT: 2, CY: 2,
  PL: 1, HU: 1, RO: 1, BG: 1, RS: 1, BA: 1, MK: 1, AL: 1, ME: 1, TR: 1, MD: 1, UA: 1,
};
export const priceLevel = (cc: string): PriceLevel => PRICE[cc] ?? 2;
export const priceSymbol = (n: number) => "€".repeat(Math.max(1, Math.min(4, n)));

/** Months (1–12) a destination is usually at its best – a transparent rule based on region and character. */
export function bestMonths(d: Destination): number[] {
  const set = new Set<number>();
  const add = (...m: number[]) => m.forEach((x) => set.add(x));
  const t = (x: Tag) => d.tags.includes(x);
  if (d.region === "scandinavia") {
    add(6, 7, 8);
    if (d.lat > 66) add(2, 3, 9);
    else add(5, 9);
    if (t("city")) add(12);
  } else if (d.region === "alps" || t("mountains")) {
    add(6, 7, 8, 9);
    add(12, 1, 2);
  } else if (t("coast") && (d.region === "southern" || d.region === "balkans")) {
    add(5, 6, 9, 10);
  } else if (d.region === "southern" || d.region === "balkans") {
    add(4, 5, 9, 10);
    if (t("city")) add(11, 3);
  } else {
    add(4, 5, 6, 9);
    if (t("coast")) add(7, 8);
    if (d.region === "central" || d.region === "eastern" || d.region === "western") add(12);
  }
  return [...set].sort((a, b) => a - b);
}

/** Recommended number of nights (same rule as the rest of the app). */
export function stayRange(d: Destination): [number, number] {
  return d.tags.includes("city") ? [2, 4] : d.tags.some((x) => x === "mountains" || x === "nature" || x === "coast") ? [2, 3] : [1, 2];
}

/** Compact month list: [5,6,9,10] → "maj–jun, sep–okt". */
export function monthRanges(months: number[], locale: "sv" | "en") {
  const fmt = (m: number) => new Date(2026, m - 1, 15).toLocaleString(locale === "sv" ? "sv-SE" : "en-GB", { month: "short" }).replace(".", "");
  const sorted = [...new Set(months)].sort((a, b) => a - b);
  if (!sorted.length) return "";
  if (sorted.length === 12) return locale === "sv" ? "Året runt" : "All year";
  // Group into runs, joining December → January.
  const runs: number[][] = [];
  for (const m of sorted) {
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1] === m - 1) last.push(m);
    else runs.push([m]);
  }
  if (runs.length > 1 && runs[0][0] === 1 && runs[runs.length - 1].slice(-1)[0] === 12) {
    const first = runs.shift()!;
    runs[runs.length - 1].push(...first);
  }
  return runs.map((r) => (r.length === 1 ? fmt(r[0]) : `${fmt(r[0])}–${fmt(r[r.length - 1])}`)).join(", ");
}

/** Interests (destination tags) a gem speaks to – used for ranking and Surprise me. */
const GEM_TAGS: Record<GemCategory, Tag[]> = {
  village: ["culture", "nature"], swim: ["nature", "coast"], viewpoint: ["scenic", "nature", "mountains"], food: ["food"], cafe: ["food", "culture"],
  hike: ["nature", "mountains"], beach: ["coast"], culture: ["culture"], experience: ["culture", "nightlife"], rail: ["scenic"], nature: ["nature"],
};
export const gemTags = (g: Gem): Tag[] => [...new Set([...(GEM_TAGS[g.category] ?? []), ...(g.filters.includes("beaches") ? (["coast"] as Tag[]) : [])])];

/** Map marker / Explore category for a gem. */
export function gemKind(g: Gem): "food" | "experience" | "gem" {
  if (g.category === "food" || g.category === "cafe" || g.filters.includes("food")) return "food";
  if (g.category === "experience" || g.category === "culture") return "experience";
  return "gem";
}
