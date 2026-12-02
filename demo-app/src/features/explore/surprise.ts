/**
 * "Surprise me": a local, rule-based random pick from destinations and Hidden Gems that fit the visitor's
 * interests, budget, month and trip length. Every pick comes with the rules it matched – nothing is invented.
 */
import { destinationById, destinations, type Tag } from "@/features/destinations/data";
import { gems } from "@/features/demo/content/gems";
import type { ItemRef } from "@/features/demo/types";
import { neighbours } from "@/features/rail/network";
import { bestMonths, gemTags, hasPhoto, priceLevel } from "./meta";

export type SurpriseInput = { interests: Tag[]; budget: 1 | 2 | 3; month: number; days: "short" | "week" | "long" };
export type SurprisePick = { ref: ItemRef; matched: { interests: Tag[]; inSeason: boolean; budgetOk: boolean; connections: number }; weight: number };

export function surpriseCandidates(input: SurpriseInput): SurprisePick[] {
  const out: SurprisePick[] = [];
  for (const d of destinations) {
    if (d.custom || !hasPhoto(d.id)) continue;
    const interests = input.interests.filter((t) => d.tags.includes(t));
    if (input.interests.length && !interests.length) continue;
    const budgetOk = priceLevel(d.cc) <= input.budget + 1;
    if (!budgetOk) continue;
    const inSeason = bestMonths(d).includes(input.month);
    const connections = neighbours(d.id).length;
    // Longer trips favour well-connected hubs to continue from; short trips favour smaller places.
    let weight = 1 + interests.length + (inSeason ? 1.5 : 0);
    if (input.days === "long") weight += Math.min(3, connections / 2);
    if (input.days === "short") weight += d.population && d.population < 200_000 ? 1 : 0;
    out.push({ ref: { kind: "destination", id: d.id }, matched: { interests, inSeason, budgetOk, connections }, weight });
  }
  for (const g of gems) {
    const tags = gemTags(g);
    const interests = input.interests.filter((t) => tags.includes(t));
    if (input.interests.length && !interests.length) continue;
    if (g.budget > input.budget) continue;
    if (!destinationById[g.destinationId]) continue;
    const inSeason = g.months.includes(input.month);
    let weight = 1.4 + interests.length + (inSeason ? 2 : -0.5);
    if (input.days === "short") weight += 1;
    out.push({ ref: { kind: "gem", id: g.id }, matched: { interests, inSeason, budgetOk: true, connections: neighbours(g.destinationId).length }, weight: Math.max(0.2, weight) });
  }
  return out;
}

/** Weighted random pick that avoids anything in `exclude`. */
export function pickSurprise(cands: SurprisePick[], exclude: Set<string>, rnd = Math.random): SurprisePick | null {
  const pool = cands.filter((c) => !exclude.has(`${c.ref.kind}:${c.ref.id}`));
  if (!pool.length) return null;
  const total = pool.reduce((a, c) => a + c.weight, 0);
  let r = rnd() * total;
  for (const c of pool) {
    r -= c.weight;
    if (r <= 0) return c;
  }
  return pool[pool.length - 1];
}
