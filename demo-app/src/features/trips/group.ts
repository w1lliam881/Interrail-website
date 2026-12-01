"use client";

/**
 * Group-trip rules (single source of truth): members, ideas & votes, shared expenses and settling up, chat.
 * Everything is stored on the trip document (`trip.group`) through `tripActions.update`.
 * Money maths lives in `./settle`.
 */
import { getTrip, tripActions, uid } from "./store";
import { buildRoute } from "./route";
import { addItemToTrip } from "@/features/demo/add-to-trip";
import { destinationById } from "@/features/destinations/data";
import type { Locale } from "@/i18n/provider";
import type { Attachment, Group, GroupExpense, GroupRole, Member, Message, Suggestion, Trip } from "./schema";

const now = () => new Date().toISOString();
export const ME_ID = "me";

function patchGroup(tripId: string, fn: (g: Group, t: Trip) => Partial<Group>) {
  const t = getTrip(tripId);
  if (!t?.group) return;
  tripActions.update(tripId, { group: { ...t.group, ...fn(t.group, t) } });
}

// ── Permissions ─────────────────────────────────────────────────────────
export type GroupPermission = "manage" | "edit" | "vote";
/** owner: everything · editor: itinerary, ideas & expenses · viewer: vote & chat. */
export function roleCan(role: GroupRole | null | undefined, p: GroupPermission) {
  if (!role) return false;
  if (p === "manage") return role === "owner";
  if (p === "edit") return role === "owner" || role === "editor";
  return true;
}
export const memberOf = (t: Trip, userId = ME_ID): Member | null => t.group?.members.find((m) => m.userId === userId) ?? null;
export const myRole = (t: Trip): GroupRole | null => memberOf(t)?.role ?? null;
export const can = (t: Trip, p: GroupPermission) => roleCan(myRole(t), p);
export const joinedIds = (t: Trip) => (t.group?.members ?? []).filter((m) => m.status === "joined").map((m) => m.userId);
export const openIdeasCount = (t: Trip) => (t.group?.suggestions ?? []).filter((s) => s.status === "open").length;

export const groupActions = {
  patch: patchGroup,
  postMessage(tripId: string, m: { authorId: string; text?: string; attachment?: Attachment | null; system?: boolean }): Message | null {
    const t = getTrip(tripId);
    if (!t?.group) return null;
    const msg: Message = { id: uid(), authorId: m.authorId, text: (m.text ?? "").slice(0, 2000), createdAt: now(), attachment: m.attachment ?? null, system: m.system ?? false };
    patchGroup(tripId, (g) => ({ messages: [...g.messages, msg] }));
    return msg;
  },
  /** Quiet system line in the chat ("Maja joined", "Itinerary updated"). */
  systemLine(tripId: string, text: string, authorId = ME_ID) {
    return this.postMessage(tripId, { authorId, text, system: true });
  },
  markRead(tripId: string) {
    patchGroup(tripId, () => ({ lastReadAt: now() }));
  },

  // ── Members ───────────────────────────────────────────────────────────
  invite(tripId: string, invites: { userId: string; role: GroupRole }[]) {
    patchGroup(tripId, (g) => ({
      members: [
        ...g.members,
        ...invites.filter((i) => !g.members.some((m) => m.userId === i.userId)).map((i) => ({ userId: i.userId, role: i.role === "owner" ? "editor" as const : i.role, status: "invited" as const, joinedAt: "" })),
      ],
    }));
  },
  /** Marks an invited member as joined. Returns false when there was nothing to accept. */
  accept(tripId: string, userId: string): boolean {
    const m = getTrip(tripId)?.group?.members.find((x) => x.userId === userId);
    if (!m || m.status !== "invited") return false;
    patchGroup(tripId, (g) => ({ members: g.members.map((x) => (x.userId === userId ? { ...x, status: "joined", joinedAt: now() } : x)) }));
    return true;
  },
  setRole(tripId: string, userId: string, role: GroupRole) {
    patchGroup(tripId, (g) => {
      if (role === "owner") {
        // Handing over ownership: the previous owner stays on as editor.
        return { ownerId: userId, members: g.members.map((m) => (m.userId === userId ? { ...m, role: "owner" } : m.role === "owner" ? { ...m, role: "editor" } : m)) };
      }
      return { members: g.members.map((m) => (m.userId === userId && m.role !== "owner" ? { ...m, role } : m)) };
    });
  },
  removeMember(tripId: string, userId: string) {
    patchGroup(tripId, (g) => {
      if (g.ownerId === userId) return {};
      const contributions = { ...g.contributions };
      delete contributions[userId];
      return { members: g.members.filter((m) => m.userId !== userId), contributions };
    });
  },

  // ── Ideas & votes ─────────────────────────────────────────────────────
  suggest(tripId: string, s: Pick<Suggestion, "kind" | "title"> & Partial<Pick<Suggestion, "note" | "refId" | "destinationId" | "byId">>): Suggestion | null {
    if (!getTrip(tripId)?.group) return null;
    const byId = s.byId ?? ME_ID;
    const sg: Suggestion = {
      id: uid(), kind: s.kind, title: s.title.slice(0, 200), note: (s.note ?? "").slice(0, 500), refId: s.refId ?? "", destinationId: s.destinationId ?? "",
      byId, createdAt: now(), votes: { [byId]: 1 }, status: "open",
    };
    patchGroup(tripId, (g) => ({ suggestions: [sg, ...g.suggestions] }));
    return sg;
  },
  /** Votes +1 / -1; voting the same way again removes the vote. */
  vote(tripId: string, suggestionId: string, userId: string, value: 1 | -1) {
    patchGroup(tripId, (g) => ({
      suggestions: g.suggestions.map((s) => {
        if (s.id !== suggestionId) return s;
        const votes = { ...s.votes };
        if (votes[userId] === value) delete votes[userId];
        else votes[userId] = value;
        return { ...s, votes };
      }),
    }));
  },
  setSuggestionStatus(tripId: string, suggestionId: string, status: Suggestion["status"]) {
    patchGroup(tripId, (g) => ({ suggestions: g.suggestions.map((s) => (s.id === suggestionId ? { ...s, status } : s)) }));
  },
  removeSuggestion(tripId: string, suggestionId: string) {
    patchGroup(tripId, (g) => ({ suggestions: g.suggestions.filter((s) => s.id !== suggestionId) }));
  },
  /**
   * Puts an idea into the itinerary: destination → new stop, activity → a plan on its stop (source "group"),
   * gem → the shared add-to-trip rule. Marks the idea "added". Returns false if nothing could be added.
   */
  addSuggestionToItinerary(tripId: string, suggestionId: string, locale: Locale): boolean {
    const t = getTrip(tripId);
    const s = t?.group?.suggestions.find((x) => x.id === suggestionId);
    if (!t || !s) return false;
    if (s.kind === "destination") {
      const dest = destinationById[s.refId] ? s.refId : destinationById[s.destinationId] ? s.destinationId : "";
      if (!dest) return false;
      const inRoute = t.originId === dest || t.stops.some((x) => x.destinationId === dest);
      if (!inRoute) tripActions.addStop(tripId, dest, 2);
    } else if (s.kind === "gem") {
      const r = addItemToTrip(tripId, { kind: "gem", id: s.refId }, locale);
      if (!r.ok) return false;
    } else {
      const fresh = getTrip(tripId)!;
      const points = buildRoute(fresh);
      const dest = s.destinationId && destinationById[s.destinationId] ? s.destinationId : fresh.stops[0]?.destinationId ?? fresh.originId;
      if (!fresh.stops.some((x) => x.destinationId === dest) && fresh.originId !== dest && destinationById[dest]) tripActions.addStop(tripId, dest, 1);
      const after = buildRoute(getTrip(tripId)!);
      const point = after.find((p) => p.destination.id === dest) ?? points.find((p) => p.destination.id === dest);
      tripActions.saveActivity(tripId, { destinationId: dest, date: point?.arrival ?? "", title: s.title, time: "", notes: s.note, url: "", source: "group", refId: s.id.slice(0, 40) });
    }
    this.setSuggestionStatus(tripId, suggestionId, "added");
    return true;
  },

  // ── Money ─────────────────────────────────────────────────────────────
  addExpense(tripId: string, e: Omit<GroupExpense, "id" | "createdAt">) {
    patchGroup(tripId, (g) => ({ expenses: [...g.expenses, { ...e, id: uid(), createdAt: now() }] }));
  },
  updateExpense(tripId: string, id: string, patch: Partial<Omit<GroupExpense, "id" | "createdAt">>) {
    patchGroup(tripId, (g) => ({ expenses: g.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
  },
  removeExpense(tripId: string, id: string) {
    patchGroup(tripId, (g) => ({ expenses: g.expenses.filter((e) => e.id !== id) }));
  },
  restoreExpense(tripId: string, e: GroupExpense) {
    patchGroup(tripId, (g) => ({ expenses: g.expenses.some((x) => x.id === e.id) ? g.expenses : [...g.expenses, e] }));
  },
  setContribution(tripId: string, userId: string, amount: number) {
    patchGroup(tripId, (g) => ({ contributions: { ...g.contributions, [userId]: Math.max(0, Math.round(amount * 100) / 100 || 0) } }));
  },
  setBudgetPerPerson(tripId: string, amount: number) {
    patchGroup(tripId, () => ({ budgetPerPerson: Math.min(1_000_000, Math.max(0, Math.round(amount) || 0)) }));
  },
  markSettled(tripId: string, s: { from: string; to: string; amount: number }) {
    patchGroup(tripId, (g) => ({ settled: [...g.settled, { ...s, at: now() }] }));
  },
  undoSettled(tripId: string, at: string) {
    patchGroup(tripId, (g) => ({ settled: g.settled.filter((s) => s.at !== at) }));
  },
};

export const isGroupTrip = (t: Trip) => !!t.group;
export const unreadCount = (t: Trip, me = "me") =>
  t.group ? t.group.messages.filter((m) => m.authorId !== me && m.createdAt > (t.group!.lastReadAt || "")).length : 0;
