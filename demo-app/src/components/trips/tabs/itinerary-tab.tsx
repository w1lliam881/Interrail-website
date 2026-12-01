"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { cn } from "@/lib/utils";
import { wsCopy } from "../workspace-copy";
import { RouteEditor } from "../route-editor";
import { DayByDay } from "../day-by-day";
import { SavedRoutes } from "../saved-routes";
import type { WorkspaceCtx } from "../trip-workspace";

/** Itinerary: edit the route (add, remove, reorder, nights) and the trip day by day (plans, notes, travel days). */
export function ItineraryTab({ trip, route, order, setOrder, selected, onSelect, rowRef, go }: WorkspaceCtx) {
  const { t } = useI18n();
  const c = useCopy(wsCopy);
  const [view, setView] = useState<"route" | "days">("route");
  return (
    <div className="pb-16">
      <div className="mb-6 inline-flex rounded-sm border border-line p-0.5" role="group">
        {(["route", "days"] as const).map((v) => (
          <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={cn("rounded-sm px-4 py-1.5 text-sm transition-colors", view === v ? "bg-night text-deep" : "text-muted hover:text-night")}>
            {v === "route" ? c.it.route : c.it.days}
          </button>
        ))}
      </div>
      {view === "route" ? (
        <>
          <RouteEditor trip={trip} order={order} setOrder={setOrder} route={route} selected={selected} onSelect={onSelect} rowRef={rowRef} />
          {trip.isSample && <p className="mt-3 max-w-md text-sm text-muted">{t.sampleNote}</p>}
          <SavedRoutes trip={trip} />
        </>
      ) : (
        <DayByDay
          trip={trip}
          route={route}
          onSelect={(i) => onSelect(i)}
          onStays={() => go("stays")}
          onTrain={(i) => { onSelect(i); go("transport"); }}
          labels={{ today: c.it.today, day: c.it.day, stayLine: c.it.stayLine, noStayLine: c.it.noStayLine, manageStays: c.it.manageStays, trainDetails: c.it.trainDetails }}
        />
      )}
    </div>
  );
}
