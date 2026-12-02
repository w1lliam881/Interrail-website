/**
 * Resolves any shareable item (destination, gem, post, story) to the same display shape, so every section
 * renders saved items, chat attachments, notifications and collections consistently.
 */
import type { Locale } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { photos } from "@/features/destinations/photos";
import { gemById } from "./content/gems";
import { postById } from "./content/posts";
import { storyById } from "./content/stories";
import { userById } from "./content/users";
import { getDemo } from "./store";
import { parseRef, type ItemRef } from "./types";

export type ItemView = {
  ref: ItemRef;
  key: string;
  title: string;
  subtitle: string;
  photo: string; // photo id ("" when none)
  href: string;
  /** Catalogue destination the item belongs to (for add-to-trip, maps and route matching). */
  destinationId: string | null;
  lat: number | null;
  lon: number | null;
};

export const itemHref = (r: ItemRef) =>
  r.kind === "destination" ? `/destinations/${r.id}` : r.kind === "gem" ? `/gems/${r.id}` : r.kind === "story" ? `/stories/${r.id}` : `/community/p/${r.id}`;

export function findPost(id: string) {
  return postById[id] ?? getDemo().myPosts.find((p) => p.id === id) ?? null;
}

export function resolveItem(refOrKey: ItemRef | string, locale: Locale): ItemView | null {
  const ref = typeof refOrKey === "string" ? parseRef(refOrKey) : refOrKey;
  const key = `${ref.kind}:${ref.id}`;
  const href = itemHref(ref);
  if (ref.kind === "destination") {
    const d = destinationById[ref.id];
    if (!d) return null;
    return { ref, key, href, title: d.name[locale], subtitle: d.country[locale], photo: photos[d.id] ? d.id : "", destinationId: d.id, lat: d.lat, lon: d.lon };
  }
  if (ref.kind === "gem") {
    const g = gemById[ref.id];
    if (!g) return null;
    const d = destinationById[g.destinationId];
    return { ref, key, href, title: g.name[locale], subtitle: d ? `${d.name[locale]} · ${d.country[locale]}` : g.cc, photo: g.photo, destinationId: g.destinationId, lat: g.lat, lon: g.lon };
  }
  if (ref.kind === "story") {
    const s = storyById[ref.id];
    if (!s) return null;
    return { ref, key, href, title: s.title[locale], subtitle: userById[s.authorId]?.name ?? "", photo: s.cover, destinationId: s.route.stops[0]?.destinationId ?? null, lat: null, lon: null };
  }
  const p = findPost(ref.id);
  if (!p) return null;
  const d = p.destinationId ? destinationById[p.destinationId] : null;
  const text = p.caption[locale];
  return {
    ref, key, href,
    title: d ? d.name[locale] : text.slice(0, 60),
    subtitle: userById[p.authorId]?.name ?? "",
    photo: p.photos[0] ?? "",
    destinationId: p.destinationId ?? null,
    lat: d?.lat ?? null,
    lon: d?.lon ?? null,
  };
}
