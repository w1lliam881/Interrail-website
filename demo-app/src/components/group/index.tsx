"use client";

/**
 * CONTRACT (owned by the Group Trips work): the trip workspace renders these for trips with `trip.group`.
 * Tabs live inside My Trips → the group trip → [People | Ideas | Expenses | Chat]. Messages exist ONLY here.
 */
import type { Trip } from "@/features/trips/schema";

export const groupTabIds = ["people", "ideas", "expenses", "chat"] as const;
export type GroupTabId = (typeof groupTabIds)[number];

/** Panel for one group tab inside the trip workspace. */
export function GroupPanel({ trip, tab }: { trip: Trip; tab: GroupTabId }) {
  return <div className="p-6 text-muted">{tab} – {trip.name}</div>;
}

/** Button (+ dialog) that creates a new group trip and invites fictional friends. Used on My Trips → Group trips. */
export function CreateGroupTripButton({ className }: { className?: string }) {
  return <button className={className}>New group trip</button>;
}
