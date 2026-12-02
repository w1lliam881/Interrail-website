"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { formatDate, useI18n } from "@/i18n/provider";
import { dName } from "@/features/destinations/util";
import { evaluate } from "@/features/rail/engine";
import { edges } from "@/features/rail/network";
import { edgeLine } from "@/features/rail/geometry";
import type { RoutePoint } from "@/features/trips/route";
import type { Trip } from "@/features/trips/schema";
import type { MapExtra } from "@/components/map/trip-map";
import { cn } from "@/lib/utils";
import { useHours } from "./route-insights";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false });

const networkLines = edges.flatMap((e) => {
  const { coords } = edgeLine(e);
  if (coords.length < 2) return [];
  return e.night ? [{ coords, night: false }, { coords, night: true }] : [{ coords, night: false }];
});

/** The live route map of a trip: follows every edit (order, nights, stops) and the selected stop. */
export function WorkspaceMap({
  trip, route, selected, onSelect, extras, onExtra, className, showNetworkToggle = true,
}: {
  trip: Trip;
  route: RoutePoint[];
  selected: number | null;
  onSelect: (i: number) => void;
  extras?: MapExtra[];
  onExtra?: (id: string) => void;
  className?: string;
  showNetworkToggle?: boolean;
}) {
  const { t, locale } = useI18n();
  const hours = useHours();
  const [net, setNet] = useState({ day: false, night: false });
  const metrics = useMemo(() => evaluate(route.map((p) => p.destination.id)), [route]);
  const points = useMemo(
    () => route.map((p, i) => ({
      lat: p.destination.lat, lon: p.destination.lon, label: dName(p.destination, locale),
      sub: i === 0 ? formatDate(p.arrival, locale, { day: "numeric", month: "short" }) : t.story.nights(p.nights),
    })),
    [route, locale, t],
  );
  const legs = useMemo(() => metrics.legs.map((l) => ({ label: hours(l.minutes[0], l.minutes[1]).replace("≈ ", ""), night: l.night, rough: l.kind === "rough" })), [metrics, hours]);
  const legGeometry = useMemo(
    () => metrics.legs.map((l) => ({ coords: l.geometry, kind: trip.trainDetails.some((d) => d.fromId === l.from && d.toId === l.to) ? ("user" as const) : l.status })),
    [metrics, trip.trainDetails],
  );

  return (
    <div className={cn("relative", className)}>
      <TripMap
        locale={locale}
        points={points}
        legs={legs}
        focus={selected}
        onSelect={onSelect}
        ariaLabel={trip.name}
        legend={t.mapUi.legend}
        fitLabel={t.mapUi.fit}
        messages={t.mapUi}
        legGeometry={legGeometry}
        network={networkLines}
        showNetwork={net}
        extras={extras}
        onExtra={onExtra}
        className="h-full w-full"
      />
      {showNetworkToggle && (
        <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1 rounded-sm border border-line bg-paper/95 p-1 text-xs backdrop-blur" role="group" aria-label={t.train.network.label}>
          {(["day", "night"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setNet((n) => ({ ...n, [k]: !n[k] }))}
              aria-pressed={net[k]}
              className={cn("inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 transition-colors", net[k] ? "bg-night text-deep" : "text-ink hover:bg-surface")}
            >
              <span className={cn("h-0.5 w-4", k === "day" ? "bg-sand" : "border-t-2 border-dashed border-alpine bg-transparent")} aria-hidden />
              {t.train.network[k]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
