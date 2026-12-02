/**
 * Explore feed: one catalogue of everything discoverable (destinations with photos, Hidden Gems, community
 * posts, travel stories, curated railway journeys), topic/filter matching, a local search index and the
 * rule-based "For You" ranking. No AI, no network: transparent rules with a stated reason per item.
 */
import { destinationById, destinations, type Destination, type Region, type Tag } from "@/features/destinations/data";
import { gems } from "@/features/demo/content/gems";
import { posts } from "@/features/demo/content/posts";
import { stories } from "@/features/demo/content/stories";
import { users } from "@/features/demo/content/users";
import { refKey, type ExploreTopic, type Gem, type ItemRef, type Post, type Story } from "@/features/demo/types";
import { journeys, type Journey } from "@/features/journeys/journeys";
import type { Trip } from "@/features/trips/schema";
import { tripStatus } from "@/features/trips/export";
import { bestMonths, gemKind, gemTags, hasPhoto, priceLevel } from "./meta";

export type GemFilter = Gem["filters"][number];

type Base = {
  key: string;
  topics: ExploreTopic[];
  cc: string | null;
  region: Region | null;
  months: number[];
  tags: Tag[];
  destinationId: string | null;
  lat: number | null;
  lon: number | null;
  /** 1–3 (gems) or 1–4 (destinations, price level) – undefined when unknown. */
  budget?: number;
  createdAt?: string;
};
export type FeedEntry =
  | (Base & { type: "destination"; ref: ItemRef; d: Destination })
  | (Base & { type: "gem"; ref: ItemRef; gem: Gem })
  | (Base & { type: "post"; ref: ItemRef; post: Post })
  | (Base & { type: "story"; ref: ItemRef; story: Story })
  | (Base & { type: "journey"; ref: null; journey: Journey });

const destTopics = (d: Destination): ExploreTopic[] => {
  const t: ExploreTopic[] = ["destinations"];
  if (d.tags.includes("food")) t.push("food");
  if (d.tags.some((x) => x === "nature" || x === "mountains" || x === "coast")) t.push("nature");
  if (d.tags.some((x) => x === "culture" || x === "nightlife")) t.push("experiences");
  return t;
};

function fromDestination(d: Destination): FeedEntry {
  return { type: "destination", key: `destination:${d.id}`, ref: { kind: "destination", id: d.id }, d, topics: destTopics(d), cc: d.cc, region: d.region, months: bestMonths(d), tags: d.tags, destinationId: d.id, lat: d.lat, lon: d.lon, budget: priceLevel(d.cc) };
}
function fromGem(g: Gem): FeedEntry {
  const d = destinationById[g.destinationId];
  const topics: ExploreTopic[] = ["gems"];
  const k = gemKind(g);
  if (k === "food") topics.push("food");
  if (k === "experience" || g.filters.includes("adventure") || g.filters.includes("culture")) topics.push("experiences");
  if (g.filters.includes("nature") || g.filters.includes("beaches")) topics.push("nature");
  if (g.filters.includes("rail") || g.category === "rail") topics.push("rail");
  return { type: "gem", key: `gem:${g.id}`, ref: { kind: "gem", id: g.id }, gem: g, topics, cc: g.cc, region: d?.region ?? null, months: g.months, tags: gemTags(g), destinationId: g.destinationId, lat: g.lat, lon: g.lon, budget: g.budget };
}
function fromPost(p: Post): FeedEntry {
  const d = p.destinationId ? destinationById[p.destinationId] : null;
  const g = p.gemId ? gems.find((x) => x.id === p.gemId) : null;
  return {
    type: "post", key: `post:${p.id}`, ref: { kind: "post", id: p.id }, post: p,
    topics: [...new Set<ExploreTopic>([...p.topics, ...(p.kind === "gem" ? (["gems"] as ExploreTopic[]) : [])])],
    cc: d?.cc ?? g?.cc ?? null, region: d?.region ?? null, months: g?.months ?? (d ? bestMonths(d) : []), tags: d?.tags ?? [],
    destinationId: d?.id ?? g?.destinationId ?? null, lat: g?.lat ?? d?.lat ?? null, lon: g?.lon ?? d?.lon ?? null, createdAt: p.createdAt,
  };
}
function fromStory(s: Story): FeedEntry {
  const first = destinationById[s.route.stops[0]?.destinationId ?? s.route.originId];
  const allTags = [...new Set(s.route.stops.flatMap((x) => destinationById[x.destinationId]?.tags ?? []))];
  return {
    type: "story", key: `story:${s.id}`, ref: { kind: "story", id: s.id }, story: s,
    topics: [...new Set<ExploreTopic>(["stories", ...s.topics])], cc: first?.cc ?? null, region: first?.region ?? null,
    months: first ? bestMonths(first) : [], tags: allTags, destinationId: first?.id ?? null, lat: first?.lat ?? null, lon: first?.lon ?? null, createdAt: s.createdAt,
  };
}
function fromJourney(j: Journey): FeedEntry {
  const first = destinationById[j.stops[0]?.id];
  const allTags = [...new Set(j.stops.flatMap((x) => destinationById[x.id]?.tags ?? []))];
  return { type: "journey", key: `journey:${j.id}`, ref: null, journey: j, topics: ["rail"], cc: first?.cc ?? null, region: first?.region ?? null, months: first ? bestMonths(first) : [], tags: allTags, destinationId: first?.id ?? null, lat: first?.lat ?? null, lon: first?.lon ?? null };
}

/** Every discoverable item. Only destinations with a verified photo appear in the feed. */
export function buildCatalogue(myPosts: Post[] = []): FeedEntry[] {
  return [
    ...destinations.filter((d) => !d.custom && hasPhoto(d.id)).map(fromDestination),
    ...gems.map(fromGem),
    ...[...myPosts, ...posts].map(fromPost),
    ...stories.map(fromStory),
    ...journeys.map(fromJourney),
  ];
}

export type ExploreFilters = { cc?: string; region?: Region; month?: number; budget?: 1 | 2 | 3; gem?: GemFilter };

export function matchesTopic(e: FeedEntry, topic: ExploreTopic) {
  if (topic === "foryou") return true;
  return e.topics.includes(topic);
}

export function applyFilters(list: FeedEntry[], f: ExploreFilters) {
  return list.filter((e) => {
    if (f.cc && e.cc !== f.cc) return false;
    if (f.region && e.region !== f.region) return false;
    if (f.month && e.months.length && !e.months.includes(f.month)) return false;
    if (f.budget) {
      if (e.type === "gem" && e.budget !== undefined && e.budget > f.budget) return false;
      // Destinations: map the 1–3 gem budget scale onto price levels 1–4.
      if (e.type === "destination" && e.budget !== undefined && e.budget > f.budget + 1) return false;
    }
    if (f.gem) {
      if (e.type !== "gem" || !e.gem.filters.includes(f.gem)) return false;
    }
    return true;
  });
}

// ── For You ranking ─────────────────────────────────────────────────────
export type Reason =
  | { kind: "interest"; tag: Tag }
  | { kind: "trip"; trip: string; place: string }
  | { kind: "saved"; place: string }
  | { kind: "season"; month: number }
  | { kind: "friend"; userId: string }
  | { kind: "new" };

export type Ranked = { entry: FeedEntry; score: number; reason: Reason | null };

/** Small deterministic hash so the order is varied but stable within a day. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

export type RankContext = {
  interests: Tag[];
  savedKeys: string[];
  trips: Trip[];
  month: number;
  /** Day seed – varies the mix day by day. */
  seed: string;
};

export function rankForYou(list: FeedEntry[], ctx: RankContext): Ranked[] {
  const savedDest = new Set<string>();
  const savedCountries = new Set<string>();
  for (const k of ctx.savedKeys) {
    const i = k.indexOf(":");
    const kind = k.slice(0, i), id = k.slice(i + 1);
    const did = kind === "destination" ? id : kind === "gem" ? gems.find((g) => g.id === id)?.destinationId : undefined;
    if (did && destinationById[did]) {
      savedDest.add(did);
      savedCountries.add(destinationById[did].cc);
    }
  }
  const upcoming = ctx.trips.filter((t) => {
    const s = tripStatus(t);
    return s === "upcoming" || s === "ongoing" || s === "draft";
  });
  const tripRegions = new Map<Region, string>();
  const tripCountries = new Map<string, { trip: string; place: string }>();
  for (const t of upcoming) {
    for (const s of t.stops) {
      const d = destinationById[s.destinationId];
      if (!d) continue;
      if (!tripRegions.has(d.region)) tripRegions.set(d.region, t.name);
      if (!tripCountries.has(d.cc)) tripCountries.set(d.cc, { trip: t.name, place: d.name.en });
    }
  }
  const recommended = new Map<string, string>();
  for (const u of users) if (u.friend) for (const r of u.recommends) {
    const key = r.startsWith("dest:") ? `destination:${r.slice(5)}` : r;
    if (!recommended.has(key)) recommended.set(key, u.id);
  }
  const savedSet = new Set(ctx.savedKeys);

  return list.map((e) => {
    let score = hash(e.key + ctx.seed) * 2.2;
    let reason: Reason | null = null;
    let best = 0;
    const bump = (n: number, r: Reason) => {
      score += n;
      if (n > best) {
        best = n;
        reason = r;
      }
    };
    const overlap = ctx.interests.filter((t) => e.tags.includes(t));
    if (overlap.length) bump(1.4 * overlap.length, { kind: "interest", tag: overlap[0] });
    if (e.cc && tripCountries.has(e.cc) && e.type !== "destination") bump(2.6, { kind: "trip", ...tripCountries.get(e.cc)! });
    else if (e.cc && tripCountries.has(e.cc)) bump(1.8, { kind: "trip", ...tripCountries.get(e.cc)! });
    else if (e.region && tripRegions.has(e.region)) score += 0.8;
    if (e.destinationId && savedDest.has(e.destinationId) && !savedSet.has(e.key)) bump(2.0, { kind: "saved", place: destinationById[e.destinationId]?.name.en ?? "" });
    else if (e.cc && savedCountries.has(e.cc)) score += 0.6;
    if (e.months.includes(ctx.month)) bump(1.2, { kind: "season", month: ctx.month });
    if (recommended.has(e.key)) bump(2.2, { kind: "friend", userId: recommended.get(e.key)! });
    // Community content and editorial pieces are what makes a feed feel alive – lift them a little.
    if (e.type === "post") score += 1.4;
    if (e.type === "story") score += 1.2;
    if (e.type === "gem") score += 1.1;
    if (e.type === "journey") score += 0.3;
    if (e.createdAt) {
      const days = (Date.now() - new Date(e.createdAt).getTime()) / 86_400_000;
      if (days < 3) bump(1.0, { kind: "new" });
      else if (days < 14) score += 0.4;
    }
    if (savedSet.has(e.key)) score -= 1.5; // already saved: less new to discover
    return { entry: e, score, reason };
  }).sort((a, b) => b.score - a.score);
}

/**
 * Varied composition: avoid the same type or the same destination twice in a row, and never repeat an item.
 * Keeps the overall ranking (greedy pick of the best remaining item that doesn't clash).
 */
export function diversify<T extends { entry: FeedEntry }>(list: T[]): T[] {
  const rest = [...list];
  const out: T[] = [];
  const seen = new Set<string>();
  while (rest.length) {
    const prev = out[out.length - 1]?.entry;
    const prev2 = out[out.length - 2]?.entry;
    let idx = rest.findIndex((x, i) => {
      if (i > 8) return true;
      const e = x.entry;
      if (prev && e.type === prev.type && prev2 && prev2.type === e.type) return false;
      if (prev && e.type === prev.type && e.type !== "destination") return false;
      if (prev && e.destinationId && e.destinationId === prev.destinationId) return false;
      return true;
    });
    if (idx < 0) idx = 0;
    const [x] = rest.splice(idx, 1);
    if (seen.has(x.entry.key)) continue;
    seen.add(x.entry.key);
    out.push(x);
  }
  return out;
}

// ── Search ──────────────────────────────────────────────────────────────
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

export type SearchHit =
  | { type: "destination"; id: string; title: string; sub: string; photo: string; href: string }
  | { type: "gem"; id: string; title: string; sub: string; photo: string; href: string }
  | { type: "post"; id: string; title: string; sub: string; photo: string; href: string }
  | { type: "story"; id: string; title: string; sub: string; photo: string; href: string }
  | { type: "user"; id: string; title: string; sub: string; photo: string; href: string };

export function search(query: string, locale: "sv" | "en", myPosts: Post[] = [], limit = 24): SearchHit[] {
  const q = norm(query.trim());
  if (q.length < 2) return [];
  const words = q.split(/\s+/);
  const score = (fields: string[]) => {
    const hay = norm(fields.join(" "));
    if (!words.every((w) => hay.includes(w))) return 0;
    const title = norm(fields[0]);
    return title.startsWith(q) ? 3 : title.includes(q) ? 2 : 1;
  };
  const hits: (SearchHit & { s: number })[] = [];
  for (const d of destinations) {
    if (d.custom) continue;
    const s = score([d.name[locale], d.name.en, d.name.sv, d.country[locale], d.country.en]);
    if (s) hits.push({ type: "destination", id: d.id, title: d.name[locale], sub: d.country[locale], photo: hasPhoto(d.id) ? d.id : "", href: `/destinations/${d.id}`, s: s + 0.5 });
  }
  for (const g of gems) {
    const d = destinationById[g.destinationId];
    const s = score([g.name[locale], g.name.en, d?.name[locale] ?? "", d?.country[locale] ?? "", g.description[locale], g.category]);
    if (s) hits.push({ type: "gem", id: g.id, title: g.name[locale], sub: d ? `${d.name[locale]} · ${d.country[locale]}` : g.cc, photo: g.photo, href: `/gems/${g.id}`, s: s + 0.4 });
  }
  for (const st of stories) {
    const author = users.find((u) => u.id === st.authorId);
    const s = score([st.title[locale], st.dek[locale], author?.name ?? "", ...st.chapters.map((c) => c.heading[locale])]);
    if (s) hits.push({ type: "story", id: st.id, title: st.title[locale], sub: author?.name ?? "", photo: st.cover, href: `/stories/${st.id}`, s: s + 0.3 });
  }
  for (const p of [...myPosts, ...posts]) {
    const author = users.find((u) => u.id === p.authorId);
    const d = p.destinationId ? destinationById[p.destinationId] : null;
    const s = score([p.caption[locale], d?.name[locale] ?? "", author?.name ?? ""]);
    if (s) hits.push({ type: "post", id: p.id, title: p.caption[locale].slice(0, 80), sub: [author?.name, d?.name[locale]].filter(Boolean).join(" · "), photo: p.photos[0] ?? "", href: `/community/p/${p.id}`, s });
  }
  for (const u of users) {
    if (u.id === "me") continue;
    const s = score([u.name, u.handle]);
    if (s) hits.push({ type: "user", id: u.id, title: u.name, sub: `@${u.handle}`, photo: "", href: `/community/u/${u.id}`, s: s + 0.2 });
  }
  return hits.sort((a, b) => b.s - a.s).slice(0, limit).map(({ s: _s, ...h }) => h as SearchHit);
}

/** Item refs friends recommend, resolved against the catalogue (unknown ids are skipped). */
export function friendRecommendations() {
  const out: { userId: string; ref: ItemRef }[] = [];
  for (const u of users) {
    if (!u.friend) continue;
    for (const r of u.recommends) {
      const ref: ItemRef = r.startsWith("dest:") ? { kind: "destination", id: r.slice(5) } : r.startsWith("gem:") ? { kind: "gem", id: r.slice(4) } : { kind: "destination", id: r };
      const ok = ref.kind === "destination" ? !!destinationById[ref.id] : gems.some((g) => g.id === ref.id);
      if (ok) out.push({ userId: u.id, ref });
    }
  }
  // Interleave by friend so the rail isn't one person's list.
  const byUser = new Map<string, typeof out>();
  for (const x of out) byUser.set(x.userId, [...(byUser.get(x.userId) ?? []), x]);
  const lists = [...byUser.values()];
  const mixed: typeof out = [];
  const seen = new Set<string>();
  for (let i = 0; lists.some((l) => l[i]); i++) for (const l of lists) if (l[i] && !seen.has(refKey(l[i].ref))) { seen.add(refKey(l[i].ref)); mixed.push(l[i]); }
  return mixed;
}
