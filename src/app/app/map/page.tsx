"use client";

import dynamic from "next/dynamic";
import { useI18n } from "@/i18n/provider";
import { useTrips } from "@/features/trips/store";
import { latestTrip } from "@/features/trips/select";

const DiscoverMap = dynamic(() => import("@/components/discover/discover-map").then((m) => m.DiscoverMap), {
  ssr: false,
  loading: () => <div className="mt-4 h-[calc(100svh-14rem)] min-h-[460px] rounded-sm border border-line bg-[var(--map-land)]" aria-busy="true" />,
});

export default function MapPage() {
  const { t } = useI18n();
  const trips = useTrips();
  const trip = trips?.length ? latestTrip(trips) : null;
  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="meta text-signal">{t.mapPage.kicker}</p>
          <h1 className="mt-2 max-w-3xl font-serif text-4xl leading-tight text-night md:text-5xl">{t.mapPage.title}</h1>
        </div>
        <p className="max-w-md text-sm text-ink">{t.mapPage.body}</p>
      </div>
      <p className="meta mt-4 text-muted">{trips === null ? "" : trip ? t.mapPage.trip(trip.name) : t.mapPage.noTrip}</p>
      <DiscoverMap tall showTrip />
    </div>
  );
}
