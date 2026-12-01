"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { gemsAlongTrip } from "@/features/explore/along-route";
import { addItemToTrip } from "@/features/demo/add-to-trip";
import { tripActions } from "@/features/trips/store";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { StatusTag } from "@/components/ui/status-tag";
import { cn } from "@/lib/utils";
import { wsCopy } from "../workspace-copy";
import { WorkspaceMap } from "../workspace-map";
import type { WorkspaceCtx } from "../trip-workspace";

/** The whole route on a live map, with Hidden Gems along it as markers and a list – one tap to add. */
export function MapTab({ trip, route, selected, onSelect }: WorkspaceCtx) {
  const { locale } = useI18n();
  const c = useCopy(wsCopy).map;
  const undoLabel = useCopy(wsCopy).ov.undo;
  const [active, setActive] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const list = useMemo(() => gemsAlongTrip(trip, 60), [trip]);
  const extras = useMemo(() => list.map((g) => ({ id: g.gem.id, lat: g.gem.lat, lon: g.gem.lon, label: g.gem.name[locale], kind: g.inTrip ? ("saved" as const) : ("gem" as const), active: g.gem.id === active })), [list, active, locale]);

  const add = (gemId: string, label: string) => {
    const before = { stops: trip.stops, activities: trip.activities };
    const r = addItemToTrip(trip.id, { kind: "gem", id: gemId }, locale);
    if (r.ok && !r.already) toast(c.addedToast(label), { actionLabel: undoLabel, action: () => tripActions.update(trip.id, before) });
  };

  return (
    <div className="mx-auto max-w-[100rem] lg:grid lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className={cn(full ? "fixed inset-0 z-[60] bg-deep" : "relative h-[62svh] border-b border-line lg:sticky lg:top-[7.75rem] lg:h-[calc(100svh-8.5rem)] lg:border-b-0 lg:border-r")}>
        <WorkspaceMap
          trip={trip}
          route={route}
          selected={selected}
          onSelect={(i) => onSelect(i)}
          extras={extras}
          onExtra={(id) => {
            setActive(id);
            document.getElementById(`gem-${id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }}
          className="h-full"
        />
        <button
          onClick={() => setFull((v) => !v)}
          aria-pressed={full}
          className="absolute right-12 top-2.5 z-10 inline-flex items-center gap-1.5 rounded-sm border border-line bg-paper/95 px-2.5 py-1.5 text-xs text-night"
        >
          {full ? <Minimize2 className="size-3.5" aria-hidden /> : <Maximize2 className="size-3.5" aria-hidden />} {full ? c.exitFullscreen : c.fullscreen}
        </button>
      </div>
      <aside className="px-4 pb-16 pt-6 sm:px-8 lg:px-6" aria-labelledby="gems-h">
        <h2 id="gems-h" className="font-serif text-2xl text-night">{c.gems}</h2>
        <p className="mt-1 text-sm text-muted">{c.gemsBody}</p>
        {list.length === 0 ? (
          <p className="mt-6 text-sm text-ink/80">{c.none} <Link href="/explore" className="text-night underline decoration-line underline-offset-4">{c.explore}</Link></p>
        ) : (
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {list.map((g) => {
              const near = destinationById[g.nearDestinationId];
              return (
                <li key={g.gem.id} id={`gem-${g.gem.id}`} className={cn("grid grid-cols-[4rem_1fr] gap-3 py-3 transition-colors", active === g.gem.id && "bg-paper")}>
                  <button onClick={() => setActive(g.gem.id)} aria-label={g.gem.name[locale]}>
                    <Photo id={g.gem.photo} alt="" className="aspect-square [&>div]:rounded-sm" sizes="64px" />
                  </button>
                  <div className="min-w-0">
                    <Link href={`/gems/${g.gem.id}`} className="block truncate font-serif text-lg leading-tight text-night hover:text-signal">{g.gem.name[locale]}</Link>
                    <p className="text-xs text-muted">
                      {near ? c.near(g.km, dName(near, locale)) : ""}{g.where === "line" && ` · ${c.detour}`}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <StatusTag status="estimated" />
                      {g.inTrip ? (
                        <span className="meta text-forest-light">✓ {c.added}</span>
                      ) : (
                        <button onClick={() => add(g.gem.id, g.gem.name[locale])} className="rounded-sm border border-line px-2.5 py-1 text-xs text-night hover:border-night/50">+ {c.add}</button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </aside>
    </div>
  );
}
