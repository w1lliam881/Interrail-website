"use client";

/**
 * Group-trip rules (single source of truth): members, ideas & votes, shared expenses and settling up, chat.
 * Everything is stored on the trip document (`trip.group`) through `tripActions.update`.
 */
import { getTrip, tripActions, uid } from "./store";
import type { Attachment, Group, GroupExpense, Message, Trip } from "./schema";

const now = () => new Date().toISOString();

function patchGroup(tripId: string, fn: (g: Group, t: Trip) => Partial<Group>) {
  const t = getTrip(tripId);
  if (!t?.group) return;
  tripActions.update(tripId, { group: { ...t.group, ...fn(t.group, t) } });
}

export const groupActions = {
  patch: patchGroup,
  postMessage(tripId: string, m: { authorId: string; text?: string; attachment?: Attachment | null; system?: boolean }): Message | null {
    const t = getTrip(tripId);
    if (!t?.group) return null;
    const msg: Message = { id: uid(), authorId: m.authorId, text: (m.text ?? "").slice(0, 2000), createdAt: now(), attachment: m.attachment ?? null, system: m.system ?? false };
    patchGroup(tripId, (g) => ({ messages: [...g.messages, msg] }));
    return msg;
  },
  markRead(tripId: string) {
    patchGroup(tripId, () => ({ lastReadAt: now() }));
  },
  addExpense(tripId: string, e: Omit<GroupExpense, "id" | "createdAt">) {
    patchGroup(tripId, (g) => ({ expenses: [...g.expenses, { ...e, id: uid(), createdAt: now() }] }));
  },
};

export const isGroupTrip = (t: Trip) => !!t.group;
export const unreadCount = (t: Trip, me = "me") =>
  t.group ? t.group.messages.filter((m) => m.authorId !== me && m.createdAt > (t.group!.lastReadAt || "")).length : 0;
