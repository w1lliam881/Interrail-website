"use client";

/**
 * Simulated group activity for the demo (fictional friends). Runs only while the browser tab is open:
 * timers live in this module, so they survive client-side navigation but never run in the background.
 *  - invitees accept a few seconds after being invited
 *  - members vote on a new suggestion
 *  - a member replies to the visitor's chat message (rule-based, in the active language) with a typing indicator
 * Nothing leaves the browser.
 */
import { useSyncExternalStore } from "react";
import { demo, type NotificationKind } from "@/features/demo/store";
import { userById } from "@/features/demo/content/users";
import { resolveItem } from "@/features/demo/items";
import { getTrip } from "@/features/trips/store";
import { groupActions, ME_ID } from "@/features/trips/group";
import type { Attachment, Message } from "@/features/trips/schema";
import type { Locale } from "@/i18n/provider";
import type { L10n } from "@/i18n/copy";
import { groupCopy, type GroupCopy } from "./copy";

const first = (id: string) => (userById[id]?.name ?? id).split(" ")[0];
const pending = new Map<string, ReturnType<typeof setTimeout>>();
function later(key: string, ms: number, fn: () => void) {
  if (pending.has(key)) return;
  pending.set(key, setTimeout(() => {
    pending.delete(key);
    fn();
  }, ms));
}
const rand = (min: number, max: number) => Math.round(min + Math.random() * (max - min));

/** Notification in both languages, built from the group copy. */
export function notifyGroup(kind: NotificationKind, tripId: string, tab: string, title: (c: GroupCopy) => string, body?: (c: GroupCopy) => string, actorId?: string) {
  const l = (f: (c: GroupCopy) => string): L10n => ({ sv: f(groupCopy.sv), en: f(groupCopy.en) });
  demo.notify({ kind, title: l(title), body: body ? l(body) : undefined, href: `/trips/${tripId}?tab=${tab}`, actorId });
}
const tripName = (tripId: string) => getTrip(tripId)?.name ?? "";

// ── Which chat is on screen (to decide whether a reply needs a notification) ──
const activeChats = new Map<string, number>();
/** Called by the chat panel on mount (true) and unmount (false); counted, so overlapping remounts can't clear it. */
export function setActiveChat(tripId: string, on: boolean) {
  activeChats.set(tripId, Math.max(0, (activeChats.get(tripId) ?? 0) + (on ? 1 : -1)));
}
const viewingChat = (tripId: string) => (activeChats.get(tripId) ?? 0) > 0 && typeof document !== "undefined" && document.visibilityState === "visible";

// ── Typing indicator store ──────────────────────────────────────────────
const typing: Record<string, string | null> = {};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
function setTyping(tripId: string, userId: string | null) {
  typing[tripId] = userId;
  emit();
}
export function useTyping(tripId: string): string | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => typing[tripId] ?? null,
    () => null,
  );
}

// ── Invitations ─────────────────────────────────────────────────────────
export function simulateAccepts(tripId: string, userIds: string[], locale: Locale) {
  const c = groupCopy[locale];
  userIds.forEach((u, i) => {
    later(`accept:${tripId}:${u}`, 3000 + i * 2200 + rand(0, 900), () => {
      if (!groupActions.accept(tripId, u)) return;
      groupActions.systemLine(tripId, c.sys.joined(first(u)), u);
      notifyGroup("invite", tripId, "people", (x) => x.sys.joined(first(u)), () => tripName(tripId), u);
    });
  });
}

// ── Votes ───────────────────────────────────────────────────────────────
export function simulateVotes(tripId: string, suggestionId: string) {
  const t = getTrip(tripId);
  if (!t?.group) return;
  const voters = t.group.members.filter((m) => m.status === "joined" && m.userId !== ME_ID).map((m) => m.userId).slice(0, 3);
  voters.forEach((u, i) => {
    later(`vote:${suggestionId}:${u}`, 2500 + i * 1800 + rand(0, 700), () => {
      const s = getTrip(tripId)?.group?.suggestions.find((x) => x.id === suggestionId);
      if (!s || s.votes[u] !== undefined || s.status !== "open") return;
      // Mostly in favour – friends are enthusiastic – with the occasional "no" so the result bar has something to show.
      groupActions.vote(tripId, suggestionId, u, Math.random() < 0.78 ? 1 : -1);
      if (i === voters.length - 1) {
        const fresh = getTrip(tripId)?.group?.suggestions.find((x) => x.id === suggestionId);
        const yes = Object.values(fresh?.votes ?? {}).filter((v) => v > 0).length;
        const no = Object.values(fresh?.votes ?? {}).filter((v) => v < 0).length;
        notifyGroup("vote", tripId, "ideas", (x) => `${s.title}: ${x.votesSummary(yes, no, 0)}`, () => tripName(tripId), u);
      }
    });
  });
}

// ── Chat replies ────────────────────────────────────────────────────────
const lines: Record<Locale, Record<string, string[]>> = {
  sv: {
    gem: ["Åh, {x}! Den har jag sett bilder på – sparar direkt.", "{x} ser magiskt ut. Föreslå den under Idéer så röstar vi?", "Ja till {x}! Hur långt är det från stationen?"],
    destination: ["{x}! Jag har alltid velat dit.", "{x} låter perfekt – hur många nätter tänker vi?", "Röstar ja på {x} redan nu."],
    post: ["Snygg bild! Där vill jag vara.", "Haha, det där är ju precis vår stil."],
    story: ["Läste den igår – så fint skrivet.", "Den rutten kan vi låna rakt av."],
    activity: ["{x} – räkna med mig!", "Bra, {x} står i planen. Jag tar med vattenflaska."],
    suggestion: ["Har röstat! Kolla Idéer.", "Bra förslag, jag är med."],
    link: ["Tack för länken, kollar ikväll.", "Sparad! Läser på tåget."],
    question: ["Bra fråga – jag tror det. Ska vi rösta om det under Idéer?", "Jag kollar och återkommer ikväll!", "Jag är med på det om ni andra är det.", "Ingen aning, men jag litar på Leos Excel-ark 😄"],
    money: ["Lägg in det under Budget så räknas uppdelningen ut automatiskt.", "Jag swishar min del så fort den står i Budget!", "Vi håller oss nog inom budget om vi lagar mat några kvällar."],
    train: ["Kom ihåg platsbiljetterna – tiderna i appen är ungefärliga, så dubbelkolla hos operatören.", "Jag tar gärna fönsterplatsen 🙋", "Tåget längs kusten är ju halva upplevelsen."],
    hello: ["Hej hej! 👋", "Tjena! Längtar redan.", "Hallå! Vad händer?"],
    thanks: ["Tack själv!", "Alltid!", "Ingen fara 🙌"],
    default: ["Låter toppen!", "Haha ja, precis.", "Jag är med!", "Kul, det blir så bra den här resan.", "Okej, noterat 👍", "Längtar så mycket nu."],
  },
  en: {
    gem: ["Oh, {x}! I've seen photos of that – saving it right now.", "{x} looks magical. Suggest it under Ideas and we'll vote?", "Yes to {x}! How far is it from the station?"],
    destination: ["{x}! I've always wanted to go.", "{x} sounds perfect – how many nights are we thinking?", "Voting yes on {x} already."],
    post: ["Great photo! I want to be there.", "Ha, that's exactly our kind of place."],
    story: ["Read it yesterday – beautifully written.", "We could borrow that route as is."],
    activity: ["{x} – count me in!", "Nice, {x} is in the plan. I'll bring a water bottle."],
    suggestion: ["Voted! Check Ideas.", "Good one, I'm in."],
    link: ["Thanks for the link, I'll look tonight.", "Saved! Reading it on the train."],
    question: ["Good question – I think so. Shall we vote on it under Ideas?", "I'll check and get back to you tonight!", "I'm in if the rest of you are.", "No idea, but I trust Leo's spreadsheet 😄"],
    money: ["Add it under Budget and the split is worked out automatically.", "I'll pay my share as soon as it's in Budget!", "We'll stay on budget if we cook a few evenings."],
    train: ["Remember seat reservations – the times in the app are indicative, so double-check with the operator.", "Dibs on the window seat 🙋", "The coastal train is half the experience."],
    hello: ["Hey hey! 👋", "Hi! Already counting the days.", "Hello! What's up?"],
    thanks: ["Thank you!", "Anytime!", "No worries 🙌"],
    default: ["Sounds great!", "Ha, exactly.", "I'm in!", "This trip is going to be so good.", "Okay, noted 👍", "Can't wait."],
  },
};

const has = (text: string, words: string[]) => words.some((w) => new RegExp(`(^|[^\\p{L}])${w}`, "iu").test(text));
const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

export function replyFor(m: Pick<Message, "text" | "attachment">, locale: Locale, tripId: string): string {
  const L = lines[locale];
  const text = m.text ?? "";
  const a: Attachment | null = m.attachment;
  if (a) {
    let name = a.title;
    if (a.kind === "destination" || a.kind === "gem" || a.kind === "post" || a.kind === "story") name = resolveItem({ kind: a.kind, id: a.id }, locale)?.title || a.title;
    if (a.kind === "activity") name = getTrip(tripId)?.activities.find((x) => x.id === a.id)?.title ?? a.title;
    const pool = L[a.kind] ?? L.default;
    return pick(pool).replace("{x}", name || "");
  }
  if (has(text, ["budget", "kost", "pris", "price", "cost", "pengar", "money", "betal", "pay", "swish", "dyr", "expensive", "kronor", "euro"])) return pick(L.money);
  if (has(text, ["tåg", "train", "platsbiljett", "reservation", "biljett", "ticket", "interrail", "nattåg", "sleeper"])) return pick(L.train);
  if (text.includes("?")) return pick(L.question);
  if (has(text, ["tack", "thanks", "thank", "tusen tack"])) return pick(L.thanks);
  if (has(text, ["hej", "hi", "hello", "hey", "tja", "tjena", "hallå"])) return pick(L.hello);
  return pick(L.default);
}

const lastResponder: Record<string, string> = {};
/** After the visitor sends a message, one joined fictional member types and replies 2–5 s later. */
export function simulateReply(tripId: string, m: Pick<Message, "text" | "attachment">, locale: Locale) {
  const t = getTrip(tripId);
  if (!t?.group) return;
  const others = t.group.members.filter((x) => x.status === "joined" && x.userId !== ME_ID).map((x) => x.userId);
  if (!others.length) return;
  const key = `reply:${tripId}`;
  // A reply already on its way? Let that one answer; the visitor's newer message is answered next time.
  if (pending.has(key)) return;
  const pool = others.length > 1 ? others.filter((u) => u !== lastResponder[tripId]) : others;
  const who = pool[Math.floor(Math.random() * pool.length)];
  lastResponder[tripId] = who;
  const startTyping = rand(600, 1200);
  const total = rand(2000, 5000);
  later(`${key}:typing`, startTyping, () => setTyping(tripId, who));
  later(key, total, () => {
    setTyping(tripId, null);
    const text = replyFor(m, locale, tripId);
    groupActions.postMessage(tripId, { authorId: who, text });
    if (!viewingChat(tripId)) {
      notifyGroup("message", tripId, "chat", () => `${userById[who]?.name ?? who}: ${text.slice(0, 80)}`, () => tripName(tripId), who);
    }
  });
}
