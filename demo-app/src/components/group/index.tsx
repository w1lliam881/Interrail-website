"use client";

/**
 * CONTRACT (owned by the Group Trips work): the trip workspace renders these for trips with `trip.group`.
 * Tabs live inside My Trips → the group trip → [People | Ideas | Expenses | Chat]. Messages exist ONLY here.
 *
 * The chat fills the viewport height minus `--group-chat-offset` (default 15rem: site header, trip header,
 * tab bar and the mobile bottom nav). The workspace can set that CSS variable on a parent to fine-tune it.
 */
import type { Trip } from "@/features/trips/schema";
import { PeoplePanel } from "./people";
import { IdeasPanel } from "./ideas";
import { ExpensesPanel } from "./expenses";
import { ChatPanel } from "./chat";

export const groupTabIds = ["people", "ideas", "expenses", "chat"] as const;
export type GroupTabId = (typeof groupTabIds)[number];

/** Panel for one group tab inside the trip workspace. */
export function GroupPanel({ trip, tab }: { trip: Trip; tab: GroupTabId }) {
  if (!trip.group) return null;
  if (tab === "people") return <PeoplePanel trip={trip} />;
  if (tab === "ideas") return <IdeasPanel trip={trip} />;
  if (tab === "expenses") return <ExpensesPanel trip={trip} />;
  return <ChatPanel trip={trip} />;
}

export { CreateGroupTripButton, CreateGroupTripDialog } from "./create";
export { GroupSummary, GroupTripCard } from "./summary";
export { InviteDialog } from "./people";
export { SuggestDialog } from "./ideas";
export { groupCopy } from "./copy";
