/**
 * The demo's shared content model. All sections (Home, Explore, Plan, My Trips, Group trips, Travel Hub,
 * Community) read the same catalogue and the same user state – never page-local mock data.
 *
 * Content references:
 *   - destinations: `@/features/destinations/data` (245 places, real coordinates, Wikidata/Wikipedia)
 *   - photos: `@/features/destinations/photos` (credited Wikimedia Commons photos, keyed by id)
 *   - gems, users, posts, stories: `./content/*` (fictional demo content, clearly labelled as such)
 */
import type { L10n } from "@/i18n/copy";
import type { Tag } from "@/features/destinations/data";

export type UserId = string; // "me" is the demo visitor

export type DemoUser = {
  id: UserId;
  handle: string;
  name: string;
  /** Monogram avatar colour (fictional people get monograms, never stock portraits). */
  color: string;
  homeCity: string; // destination id
  cc: string;
  bio: L10n;
  interests: Tag[];
  /** Countries (ISO cc) and cities (destination ids) the user has visited. */
  countries: string[];
  cities: string[];
  railJourneys: number;
  followers: number;
  following: number;
  achievements: AchievementId[];
  cover: string; // photo id
  /** Public recommendations (destination or gem ids, prefixed "dest:" / "gem:"). */
  recommends: string[];
  /** Friend of the demo visitor (shows in "Friends' discoveries", invitable to group trips). */
  friend: boolean;
};

export type GemCategory = "village" | "swim" | "viewpoint" | "food" | "cafe" | "hike" | "beach" | "culture" | "experience" | "rail" | "nature";

export type Gem = {
  id: string;
  name: L10n;
  category: GemCategory;
  /** Filters on Explore: nature · food · beaches · culture · adventure · rail */
  filters: ("nature" | "food" | "beaches" | "culture" | "adventure" | "rail")[];
  /** Nearest catalogue destination with a station – used for "add to trip", the route and rail links. */
  destinationId: string;
  cc: string;
  lat: number;
  lon: number;
  /** Photo id from the photo library (a photo of the place or its town). */
  photo: string;
  /** When the photo shows the surrounding town/area rather than the gem itself, say what it shows. */
  photoShows?: L10n;
  description: L10n;
  /** Months (1–12) when it is at its best. */
  months: number[];
  bestTime: L10n;
  /** 1 = almost free · 2 = moderate · 3 = treat. Approximate, labelled as an estimate in the UI. */
  budget: 1 | 2 | 3;
  budgetNote: L10n;
  /** Nearest railway station by name. */
  station: string;
  /** Approximate distance from the station in km, plus how. */
  distanceKm: number;
  howTo: L10n;
  tips: L10n[];
  /** How long to plan for, in hours. */
  hours: number;
};

export type PostKind = "photo" | "clip" | "route" | "gem" | "tip" | "update" | "memory";

export type Comment = { id: string; authorId: UserId; text: string; createdAt: string };

export type Post = {
  id: string;
  authorId: UserId;
  kind: PostKind;
  /** Photo ids. A "clip" is a locally simulated short video (slow pan across its photos). */
  photos: string[];
  caption: L10n;
  destinationId?: string;
  gemId?: string;
  /** A shared railway route that can be copied into a personal trip. */
  route?: { name: L10n; originId: string; stops: { destinationId: string; nights: number }[] };
  /** Explore categories this post belongs to. */
  topics: ExploreTopic[];
  createdAt: string; // ISO
  likes: number; // base count from other (fictional) people
  comments: Comment[];
};

export type Story = {
  id: string;
  authorId: UserId;
  title: L10n;
  dek: L10n;
  cover: string;
  minutes: number;
  chapters: { heading: L10n; body: L10n; photo: string; destinationId?: string }[];
  /** The route the story follows – can become a trip. */
  route: { originId: string; stops: { destinationId: string; nights: number }[] };
  topics: ExploreTopic[];
  createdAt: string;
};

export type ExploreTopic = "foryou" | "gems" | "destinations" | "food" | "nature" | "experiences" | "rail" | "stories";

export type AchievementId =
  | "first-interrail"
  | "five-countries"
  | "night-train"
  | "gem-hunter"
  | "alpine"
  | "ten-cities"
  | "group-planner"
  | "storyteller"
  | "early-bird"
  | "slow-traveller";

/** A reference to anything that can be saved, liked, shared or added to a trip. */
export type ItemKind = "destination" | "gem" | "post" | "story";
export type ItemRef = { kind: ItemKind; id: string };
export const refKey = (r: ItemRef) => `${r.kind}:${r.id}`;
export const parseRef = (key: string): ItemRef => {
  const i = key.indexOf(":");
  return { kind: key.slice(0, i) as ItemKind, id: key.slice(i + 1) };
};
