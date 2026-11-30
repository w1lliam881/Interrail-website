"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { formatDate, useI18n } from "@/i18n/provider";
import { useTrips } from "@/features/trips/store";
import { buildRoute } from "@/features/trips/route";
import { dCountry, dLine, dName } from "@/features/destinations/util";
import { latestTrip } from "@/components/trips/trip-home";
import { Photo } from "@/components/ui/photo";
import { LinkButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false });

export default function MapPage() {
  const trips = useTrips();
  const { t, locale } = useI18n();
  const trip = trips?.length ? latestTrip(trips) : null;
  const route = useMemo(() => (trip ? buildRoute(trip) : []), [trip]);
  const points = useMemo(() => route.map((p) => ({ lat: p.destination.lat, lon: p.destination.lon, label: dName(p.destination, locale) })), [route, locale]);
  const [sel, setSel] = useState<number | null>(null);

  if (trips === null) return <div className="h-[70vh]" aria-busy="true" />;
  if (!trip || route.length < 2)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="text-ink/80">{t.app.map.none}</p>
        <LinkButton href={trip ? `/app/trips/${trip.id}` : "/app/trips/new"} variant="signal" className="mt-6">
          {trip ? t.app.builder.add : t.app.empty.create}
        </LinkButton>
      </div>
    );

  const s = sel != null ? route[sel] : null;
  return (
    <div className="relative h-[calc(100svh-3.5rem-4.25rem)] md:h-[calc(100svh-3.5rem)]">
      <TripMap locale={locale} points={points} focus={sel} ariaLabel={trip.name} approxLabel={t.story.approx} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 top-0 p-3 sm:p-5">
        <div className="pointer-events-auto inline-block max-w-full rounded-sm bg-paper/95 p-3 shadow-soft backdrop-blur">
          <Link href={`/app/trips/${trip.id}`} className="font-serif text-xl text-night hover:text-signal">{trip.name}</Link>
          <div className="mt-2 flex gap-1.5 overflow-x-auto" role="listbox" aria-label={t.app.map.select}>
            {route.map((p, i) => (
              <button
                key={(p.stopId ?? "o") + i}
                role="option"
                aria-selected={sel === i}
                onClick={() => setSel(i)}
                className={cn("meta shrink-0 rounded-full border px-2.5 py-1", sel === i ? "border-signal bg-signal text-white" : "border-line text-ink hover:border-night")}
              >
                {i > 0 && `${i} · `}{dName(p.destination, locale)}
              </button>
            ))}
          </div>
        </div>
      </div>
      {s && (
        <aside className="absolute inset-x-3 bottom-3 flex gap-4 rounded-sm bg-paper p-3 shadow-lift sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-96">
          <Photo id={s.destination.id} alt={dName(s.destination, locale)} className="h-24 w-28 shrink-0 [&>div]:rounded-sm" sizes="112px" />
          <div className="min-w-0">
            <p className="meta text-signal">
              {sel === 0 ? t.app.builder.origin : `${formatDate(s.arrival, locale, { day: "numeric", month: "short" })} · ${t.story.nights(s.nights)}`}
            </p>
            <h2 className="font-serif text-2xl leading-tight text-night">{dName(s.destination, locale)}</h2>
            <p className="meta text-muted">{dCountry(s.destination, locale)}</p>
            <p className="mt-1 line-clamp-2 text-sm text-ink/75">{dLine(s.destination, locale)}</p>
          </div>
        </aside>
      )}
    </div>
  );
}
