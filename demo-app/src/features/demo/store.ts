"use client";

/**
 * The demo's shared user state – everything that is not a trip document: saved items and collections,
 * likes, comments, follows, the visitor's own posts, notifications, recently viewed, the Home → Plan draft.
 * Trips live in `@/features/trips/store` (same browser, same reset). Both are local-first (localStorage).
 *
 * Usage:   const saved = useDemo((s) => s.saved);   demo.toggleSave({ kind: "gem", id });
 */
import { useSyncExternalStore } from "react";
import type { L10n } from "@/i18n/copy";
import type { Tag } from "@/features/destinations/data";
import { refKey, type Comment, type ItemRef, type Post, type UserId } from "./types";
import { daysAgo, hoursAgo } from "./time";
import { ME } from "./content/users";

export const STATE_KEY = "otr.demo.state.v1";

export type NotificationKind = "message" | "invite" | "vote" | "itinerary" | "expense" | "social" | "booking" | "system";
export type DemoNotification = {
  id: string;
  kind: NotificationKind;
  title: L10n;
  body?: L10n;
  href: string;
  actorId?: UserId;
  createdAt: string;
  read: boolean;
};

export type Collection = { id: string; name: string; keys: string[]; createdAt: string; cover?: string };

/** What the visitor picked on Home – the trip builder opens with these filled in. */
export type PlanDraft = {
  destinationId?: string;
  countries?: string[];
  days?: number;
  budget?: number;
  currency?: string;
  travellers?: number;
  interests?: Tag[];
  style?: "slow" | "balanced" | "fast";
};

export type DemoState = {
  version: 1;
  profile: { name: string; handle: string; bio: string; homeCity: string; interests: Tag[] };
  /** Item keys ("gem:vintgar-gorge", "destination:bled", "post:p-1", "story:s-1"), newest first. */
  saved: { key: string; at: string }[];
  collections: Collection[];
  likes: string[];
  /** Comments the visitor added, per item key. */
  comments: Record<string, Comment[]>;
  follows: UserId[];
  myPosts: Post[];
  notifications: DemoNotification[];
  recent: string[];
  /** Shares: item key → where it was sent. */
  shares: { key: string; to: string; at: string }[];
  planDraft: PlanDraft | null;
};

function seedState(): DemoState {
  return {
    version: 1,
    profile: {
      name: "Alex Berg",
      handle: "alex.onrails",
      bio: "",
      homeCity: "stockholm",
      interests: ["mountains", "food", "scenic", "culture"],
    },
    saved: [
      { key: "gem:vintgar-gorge", at: daysAgo(3) },
      { key: "destination:bled", at: daysAgo(3) },
      { key: "destination:lauterbrunnen", at: daysAgo(8) },
      { key: "gem:bernina-window", at: daysAgo(9) },
      { key: "destination:porto", at: daysAgo(14) },
      { key: "destination:cinqueterre", at: daysAgo(15) },
      { key: "story:s-alps-slowly", at: daysAgo(4) },
    ],
    collections: [
      { id: "col-bucket", name: "My European Bucket List", keys: ["destination:lauterbrunnen", "destination:cinqueterre", "destination:porto", "gem:bernina-window"], createdAt: daysAgo(40) },
      { id: "col-summer", name: "Summer 2027", keys: ["destination:cinqueterre", "destination:bled", "gem:vintgar-gorge"], createdAt: daysAgo(20) },
      { id: "col-rail", name: "Dream Railway Routes", keys: ["gem:bernina-window", "story:s-alps-slowly"], createdAt: daysAgo(18) },
      { id: "col-friends", name: "Places to Visit with Friends", keys: ["destination:cinqueterre"], createdAt: daysAgo(12) },
      { id: "col-gems", name: "Hidden Gems", keys: ["gem:vintgar-gorge", "gem:bernina-window"], createdAt: daysAgo(10) },
    ],
    likes: ["post:p-bernina-morning"],
    comments: {},
    follows: ["maja", "leo", "sofia", "noah", "amelie", "freya"],
    myPosts: [],
    notifications: [
      { id: "n-1", kind: "expense", title: { sv: "Maja lade till en utgift", en: "Maja added an expense" }, body: { sv: "Cinque Terre-kort (4 st) · Rivieran med gänget", en: "Cinque Terre cards (x4) · Riviera with the crew" }, href: "/trips/trip-riviera-friends?tab=expenses", actorId: "maja", createdAt: hoursAgo(20), read: false },
      { id: "n-2", kind: "vote", title: { sv: "Sofia föreslog Mercato delle Erbe", en: "Sofia suggested Mercato delle Erbe" }, body: { sv: "Rösta i Rivieran med gänget", en: "Vote in Riviera with the crew" }, href: "/trips/trip-riviera-friends?tab=ideas", actorId: "sofia", createdAt: daysAgo(2, 20), read: false },
      { id: "n-3", kind: "social", title: { sv: "Leo började följa dig", en: "Leo started following you" }, href: "/community/u/leo", actorId: "leo", createdAt: daysAgo(3), read: true },
      { id: "n-4", kind: "booking", title: { sv: "Demobokning bekräftad", en: "Demo booking confirmed" }, body: { sv: "Hostel Am Mönchsberg, Salzburg", en: "Hostel Am Mönchsberg, Salzburg" }, href: "/trips/trip-alpine-december?tab=documents", createdAt: daysAgo(5), read: true },
    ],
    recent: ["destination:salzburg", "gem:vintgar-gorge", "destination:bled", "destination:innsbruck"],
    shares: [],
    planDraft: null,
  };
}

let state: DemoState | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function load(): DemoState {
  if (state) return state;
  try {
    const raw = localStorage.getItem(STATE_KEY);
    const parsed = raw ? (JSON.parse(raw) as DemoState) : null;
    state = parsed && parsed.version === 1 ? { ...seedState(), ...parsed } : seedState();
    if (!raw) persist();
  } catch {
    state = seedState();
  }
  return state;
}
function persist() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {}
}
function set(fn: (s: DemoState) => Partial<DemoState>) {
  const cur = load();
  state = { ...cur, ...fn(cur) };
  persist();
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STATE_KEY) {
      state = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

const SERVER = seedState();
/**
 * Select a slice of demo state. The selector must return a value that is stable for unchanged state
 * (select a field, don't build new arrays/objects inside – derive those with useMemo in the component).
 */
export function useDemo<T>(select: (s: DemoState) => T): T {
  return useSyncExternalStore(subscribe, () => select(load()), () => select(SERVER));
}
/** True once the browser state is loaded (SSR renders seed data). */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
export const getDemo = () => load();

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2));
const nowIso = () => new Date().toISOString();

export const demo = {
  // ── Saving & collections ────────────────────────────────────────────
  isSaved: (r: ItemRef) => load().saved.some((x) => x.key === refKey(r)),
  toggleSave(r: ItemRef): boolean {
    const key = refKey(r);
    const on = load().saved.some((x) => x.key === key);
    set((s) => ({
      saved: on ? s.saved.filter((x) => x.key !== key) : [{ key, at: nowIso() }, ...s.saved],
      // Unsaving also removes it from collections, so saved views stay consistent.
      collections: on ? s.collections.map((c) => ({ ...c, keys: c.keys.filter((k) => k !== key) })) : s.collections,
    }));
    return !on;
  },
  createCollection(name: string, firstKey?: string): Collection {
    const c: Collection = { id: `col-${uid().slice(0, 8)}`, name: name.trim().slice(0, 60) || "Collection", keys: firstKey ? [firstKey] : [], createdAt: nowIso() };
    set((s) => ({ collections: [...s.collections, c] }));
    if (firstKey && !load().saved.some((x) => x.key === firstKey)) set((s) => ({ saved: [{ key: firstKey, at: nowIso() }, ...s.saved] }));
    return c;
  },
  renameCollection(id: string, name: string) {
    set((s) => ({ collections: s.collections.map((c) => (c.id === id ? { ...c, name: name.trim().slice(0, 60) || c.name } : c)) }));
  },
  deleteCollection(id: string) {
    set((s) => ({ collections: s.collections.filter((c) => c.id !== id) }));
  },
  restoreCollection(c: Collection) {
    set((s) => ({ collections: s.collections.some((x) => x.id === c.id) ? s.collections : [...s.collections, c] }));
  },
  /** Adds to (or removes from) a collection. Adding also saves the item. */
  toggleInCollection(collectionId: string, key: string) {
    const col = load().collections.find((c) => c.id === collectionId);
    if (!col) return;
    const has = col.keys.includes(key);
    set((s) => ({
      collections: s.collections.map((c) => (c.id === collectionId ? { ...c, keys: has ? c.keys.filter((k) => k !== key) : [key, ...c.keys] } : c)),
      saved: has || s.saved.some((x) => x.key === key) ? s.saved : [{ key, at: nowIso() }, ...s.saved],
    }));
  },

  // ── Social ──────────────────────────────────────────────────────────
  isLiked: (key: string) => load().likes.includes(key),
  toggleLike(key: string): boolean {
    const on = load().likes.includes(key);
    set((s) => ({ likes: on ? s.likes.filter((k) => k !== key) : [key, ...s.likes] }));
    return !on;
  },
  addComment(key: string, text: string): Comment | null {
    const t = text.trim().slice(0, 600);
    if (!t) return null;
    const c: Comment = { id: uid(), authorId: ME, text: t, createdAt: nowIso() };
    set((s) => ({ comments: { ...s.comments, [key]: [...(s.comments[key] ?? []), c] } }));
    return c;
  },
  removeComment(key: string, id: string) {
    set((s) => ({ comments: { ...s.comments, [key]: (s.comments[key] ?? []).filter((c) => c.id !== id) } }));
  },
  isFollowing: (userId: UserId) => load().follows.includes(userId),
  toggleFollow(userId: UserId): boolean {
    const on = load().follows.includes(userId);
    set((s) => ({ follows: on ? s.follows.filter((u) => u !== userId) : [...s.follows, userId] }));
    return !on;
  },
  addPost(p: Omit<Post, "id" | "authorId" | "createdAt" | "likes" | "comments">): Post {
    const post: Post = { ...p, id: `my-${uid().slice(0, 8)}`, authorId: ME, createdAt: nowIso(), likes: 0, comments: [] };
    set((s) => ({ myPosts: [post, ...s.myPosts] }));
    return post;
  },
  removePost(id: string) {
    set((s) => ({ myPosts: s.myPosts.filter((p) => p.id !== id) }));
  },
  recordShare(key: string, to: string) {
    set((s) => ({ shares: [{ key, to, at: nowIso() }, ...s.shares].slice(0, 100) }));
  },

  // ── Notifications ───────────────────────────────────────────────────
  notify(n: Omit<DemoNotification, "id" | "createdAt" | "read">) {
    const item: DemoNotification = { ...n, id: uid(), createdAt: nowIso(), read: false };
    set((s) => ({ notifications: [item, ...s.notifications].slice(0, 60) }));
    return item;
  },
  markRead(id: string) {
    set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
  },
  markAllRead() {
    set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
  },

  // ── Misc ────────────────────────────────────────────────────────────
  pushRecent(key: string) {
    if (load().recent[0] === key) return;
    set((s) => ({ recent: [key, ...s.recent.filter((k) => k !== key)].slice(0, 16) }));
  },
  setPlanDraft(d: PlanDraft | null) {
    set(() => ({ planDraft: d }));
  },
  setProfile(p: Partial<DemoState["profile"]>) {
    set((s) => ({ profile: { ...s.profile, ...p } }));
  },
};

/** Drops in-memory state (used by the demo reset). */
export function reloadDemoState() {
  state = null;
  emit();
}
