"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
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
      <TripMap locale={locale} points={points} focus={sel} ariaLabel={trip.name} controlsTop className="absolute inset-0" />
      <div className="pointer-events-none absolute left-3 top-3 sm:left-5 sm:top-5">
        <div className="pointer-events-auto rounded-sm bg-paper/95 px-4 py-3 shadow-soft backdrop-blur">
          <p className="meta text-muted">{t.app.map.title}</p>
          <Link href={`/app/trips/${trip.id}`} className="font-serif text-xl text-night hover:text-signal">{trip.name}</Link>
          <p className="meta mt-1 text-muted">{t.story.approx}</p>
        </div>
      </div>
      <AnimatePresence>
        {s && (
          <motion.aside
            key={sel}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="absolute inset-x-3 bottom-36 rounded-sm bg-paper p-4 shadow-lift sm:inset-x-auto sm:bottom-40 sm:left-5 sm:w-96"
          >
            <p className="meta text-signal">
              {sel === 0 ? t.app.builder.origin : `${formatDate(s.arrival, locale, { day: "numeric", month: "short" })} · ${t.story.nights(s.nights)}`}
            </p>
            <h2 className="font-serif text-3xl leading-tight text-night">{dName(s.destination, locale)}</h2>
            <p className="meta text-muted">{dCountry(s.destination, locale)}</p>
            <p className="mt-2 text-sm text-ink/75">{dLine(s.destination, locale)}</p>
          </motion.aside>
        )}
      </AnimatePresence>
      {/* Photo strip of stops */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/60 to-transparent pb-3 pt-8">
        <ul className="flex snap-x gap-2.5 overflow-x-auto px-3 sm:px-5" role="listbox" aria-label={t.app.map.select}>
          {route.map((p, i) => (
            <li key={(p.stopId ?? "o") + i} className="snap-start">
              <button
                role="option"
                aria-selected={sel === i}
                onClick={() => setSel(i)}
                className={cn("group relative block h-24 w-32 overflow-hidden rounded-sm text-left ring-2 transition-all sm:w-40", sel === i ? "ring-signal" : "ring-transparent hover:ring-white/70")}
              >
                <Photo id={p.destination.id} alt="" className="absolute inset-0" imgClassName="transition-transform duration-500 group-hover:scale-105" sizes="160px" />
                <span className="absolute inset-0 bg-gradient-to-t from-night/85 to-transparent" aria-hidden />
                <span className="meta absolute left-2 top-2 text-white/80">{i === 0 ? "00" : String(i).padStart(2, "0")}</span>
                <span className="absolute bottom-2 left-2 right-2 truncate font-serif text-lg text-white">{dName(p.destination, locale)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
