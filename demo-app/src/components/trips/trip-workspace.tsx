"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Map as MapIcon, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { useTrip } from "@/features/trips/store";
import { buildRoute, type RoutePoint } from "@/features/trips/route";
import { unreadCount } from "@/features/trips/group";
import type { Stop, Trip } from "@/features/trips/schema";
import { GroupPanel, groupTabIds, type GroupTabId } from "@/components/group";
import { cn } from "@/lib/utils";
import { wsCopy } from "./workspace-copy";
import { WorkspaceHeader } from "./workspace-header";
import { WorkspaceMap } from "./workspace-map";
import { OverviewTab } from "./tabs/overview-tab";
import { ItineraryTab } from "./tabs/itinerary-tab";
import { MapTab } from "./tabs/map-tab";
import { TransportTab } from "./tabs/transport-tab";
import { StaysTab } from "./tabs/stays-tab";
import { ActivitiesTab } from "./tabs/activities-tab";
import { BudgetTab } from "./tabs/budget-tab";
import { DocumentsTab } from "./tabs/documents-tab";
import { JournalTab } from "./tabs/journal-tab";

export const planTabIds = ["overview", "itinerary", "map", "transport", "stays", "activities", "budget", "documents", "journal"] as const;
export type PlanTabId = (typeof planTabIds)[number];
export type TabId = PlanTabId | GroupTabId;

/** Old tab names (earlier trip view, notifications) → the workspace tabs. */
const aliases: Record<string, TabId> = { route: "itinerary", days: "itinerary", bookings: "documents", tickets: "documents" };
/** Tabs that show the live map next to the planning panel on large screens. */
const withMap = new Set<TabId>(["overview", "itinerary", "transport", "stays", "activities"]);

/** Everything a tab needs from the workspace. */
export type WorkspaceCtx = {
  trip: Trip;
  route: RoutePoint[];
  order: Stop[];
  setOrder: (s: Stop[]) => void;
  selected: number | null;
  onSelect: (i: number | null) => void;
  rowRef: (i: number, el: HTMLElement | null) => void;
  go: (tab: TabId) => void;
};

export function TripWorkspace({ id }: { id: string }) {
  return (
    <Suspense fallback={<div className="h-[60vh]" aria-busy="true" />}>
      <Loader id={id} />
    </Suspense>
  );
}

function Loader({ id }: { id: string }) {
  const trip = useTrip(id);
  const { t } = useI18n();
  if (trip === undefined) return <div className="h-[60vh]" aria-busy="true" />;
  if (trip === null)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="text-ink/80">{t.app.builder.notFound}</p>
        <Link href="/trips" className="mt-6 inline-block underline decoration-signal underline-offset-4">{t.app.builder.back}</Link>
      </div>
    );
  return <Workspace trip={trip} />;
}

function Workspace({ trip }: { trip: Trip }) {
  const c = useCopy(wsCopy);
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get("tab") ?? "overview";
  const groupTabs = trip.group ? groupTabIds : [];
  const all: TabId[] = [...planTabIds, ...groupTabs];
  const asked = (aliases[raw] ?? raw) as TabId;
  const tab: TabId = all.includes(asked) ? asked : "overview";

  const [order, setOrder] = useState<Stop[]>(trip.stops);
  useEffect(() => setOrder(trip.stops), [trip.stops]);
  const [selected, setSelected] = useState<number | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const rows = useRef(new Map<number, HTMLElement>());
  const route = useMemo(() => buildRoute({ ...trip, stops: order }), [trip, order]);

  const go = useCallback(
    (next: TabId) => {
      const q = new URLSearchParams(params.toString());
      q.set("tab", next);
      router.replace(`/trips/${trip.id}?${q.toString()}`, { scroll: false });
      // Keep the tab bar in view: jump back to the top of the tab content when scrolled past it.
      const top = document.getElementById("ws-top");
      if (top && window.scrollY > top.offsetTop - 64) window.scrollTo({ top: top.offsetTop - 64 });
    },
    [params, router, trip.id],
  );
  const onSelect = useCallback((i: number | null) => {
    setSelected(i);
    if (i != null) rows.current.get(i)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);
  const rowRef = useCallback((i: number, el: HTMLElement | null) => {
    if (el) rows.current.set(i, el);
  }, []);
  const ctx: WorkspaceCtx = { trip, route, order, setOrder, selected, onSelect, rowRef, go };
  const unread = unreadCount(trip);
  const sideMap = withMap.has(tab);

  return (
    <div className="pb-10">
      <WorkspaceHeader trip={trip} route={route} />
      {/* Tabs – one sticky, horizontally scrollable bar */}
      <div id="ws-top" />
      <nav id="ws-tabs" aria-label={c.tabsLabel} className="sticky top-16 z-30 border-b border-line bg-deep/95 backdrop-blur">
        <div className="no-scrollbar mx-auto flex max-w-[100rem] gap-1 overflow-x-auto px-4 sm:px-8" role="tablist">
          {all.map((id) => {
            const on = id === tab;
            const isGroup = (groupTabIds as readonly string[]).includes(id);
            return (
              <button
                key={id}
                role="tab"
                aria-selected={on}
                onClick={() => go(id)}
                data-tab={id}
                className={cn(
                  "relative shrink-0 whitespace-nowrap px-3 py-3.5 text-sm transition-colors",
                  on ? "text-night" : "text-muted hover:text-night",
                  isGroup && id === groupTabs[0] && "ml-3 before:absolute before:-left-2 before:top-1/2 before:h-4 before:w-px before:-translate-y-1/2 before:bg-line",
                )}
              >
                {c.tabs[id]}
                {id === "chat" && unread > 0 && (
                  <span className="ml-1.5 inline-grid min-w-[1.15rem] place-items-center rounded-full bg-rail px-1 font-mono text-[10px] leading-[1.15rem] text-white" aria-label={`${unread}`}>{unread}</span>
                )}
                {on && <motion.span layoutId="ws-tab" className="absolute inset-x-3 -bottom-px h-0.5 bg-rail" />}
              </button>
            );
          })}
        </div>
      </nav>

      {tab === "map" ? (
        <MapTab {...ctx} />
      ) : sideMap ? (
        <div className="mx-auto max-w-[100rem] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
          <div className="min-w-0 px-4 pt-6 sm:px-8 lg:pt-8">
            <TabBody tab={tab} ctx={ctx} />
          </div>
          <aside className="hidden lg:block">
            <div className="sticky top-[7.75rem] h-[calc(100svh-8.5rem)] border-l border-line">
              <WorkspaceMap trip={trip} route={route} selected={selected} onSelect={(i) => onSelect(i)} className="h-full" />
            </div>
          </aside>
        </div>
      ) : (
        <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-8 lg:pt-8">
          {(groupTabIds as readonly string[]).includes(tab) ? <GroupPanel trip={trip} tab={tab as GroupTabId} /> : <TabBody tab={tab} ctx={ctx} />}
        </div>
      )}

      {/* Mobile: the map one tap away, full screen */}
      {sideMap && (
        <button
          onClick={() => setMapOpen(true)}
          className="fixed bottom-24 right-4 z-30 inline-flex items-center gap-2 rounded-sm bg-night px-4 py-2.5 text-sm font-medium text-deep shadow-lift lg:hidden"
        >
          <MapIcon className="size-4" aria-hidden /> {c.showMap}
        </button>
      )}
      {mapOpen && (
        <div className="fixed inset-0 z-[60] bg-deep lg:hidden" role="dialog" aria-modal="true" aria-label={trip.name}>
          <WorkspaceMap trip={trip} route={route} selected={selected} onSelect={(i) => setSelected(i)} className="h-full" />
          <button onClick={() => setMapOpen(false)} className="absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-sm border border-line bg-paper px-3 py-2 text-sm text-night shadow-lift">
            <X className="size-4" aria-hidden /> {c.closeMap}
          </button>
        </div>
      )}
    </div>
  );
}

function TabBody({ tab, ctx }: { tab: TabId; ctx: WorkspaceCtx }) {
  switch (tab) {
    case "overview": return <OverviewTab {...ctx} />;
    case "itinerary": return <ItineraryTab {...ctx} />;
    case "transport": return <TransportTab {...ctx} />;
    case "stays": return <StaysTab {...ctx} />;
    case "activities": return <ActivitiesTab {...ctx} />;
    case "budget": return <BudgetTab {...ctx} />;
    case "documents": return <DocumentsTab {...ctx} />;
    case "journal": return <JournalTab {...ctx} />;
    default: return null;
  }
}
