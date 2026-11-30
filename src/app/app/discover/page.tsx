"use client";

import { useMemo } from "react";
import { useI18n } from "@/i18n/provider";
import { tripActions, useTrips } from "@/features/trips/store";
import { latestTrip } from "@/components/trips/trip-home";
import { DestinationBrowser } from "@/components/trips/destination-picker";

export default function DiscoverPage() {
  const { t } = useI18n();
  const trips = useTrips();
  const trip = trips?.length ? latestTrip(trips) : null;
  const inRoute = useMemo(() => new Set(trip?.stops.map((s) => s.destinationId) ?? []), [trip]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
      <header className="mb-8 border-b border-night pb-6">
        <h1 className="font-serif text-5xl text-night">{t.app.discover.title}</h1>
        <p className="mt-3 max-w-xl text-ink/75">{t.app.discover.body}</p>
        {trips !== null && (
          <p className="meta mt-4 text-muted">{trip ? t.app.discover.addTo(trip.name) : t.app.discover.needTrip}</p>
        )}
      </header>
      <DestinationBrowser
        inRoute={inRoute}
        onAdd={trip ? (id) => tripActions.addStop(trip.id, id) : undefined}
      />
    </div>
  );
}
