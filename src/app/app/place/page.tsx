"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ExternalLink, MapPin, Plus } from "lucide-react";
import { z } from "zod";
import { useI18n } from "@/i18n/provider";
import { destinations, countryNames } from "@/features/destinations/data";
import { haversineKm } from "@/features/route/distance";
import { tripActions, useTrips } from "@/features/trips/store";
import { latestTrip } from "@/features/trips/select";
import { mapLink, operators, stayLinks } from "@/features/links/external";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false });

const paramsSchema = z.object({
  id: z.string().regex(/^osm:[NWR]\d+$/),
  name: z.string().min(1).max(120),
  country: z.string().max(80),
  cc: z.string().length(2),
  lat: z.coerce.number().min(30).max(75),
  lon: z.coerce.number().min(-30).max(50),
});

export default function PlacePage() {
  return (
    <Suspense>
      <Place />
    </Suspense>
  );
}

function Place() {
  const { t, locale } = useI18n();
  const pp = t.placePage;
  const router = useRouter();
  const sp = useSearchParams();
  const parsed = paramsSchema.safeParse(Object.fromEntries(sp.entries()));
  const trips = useTrips();
  const trip = trips?.length ? latestTrip(trips) : null;
  if (!parsed.success) return <p className="mx-auto max-w-md px-4 py-24 text-center text-ink/80">{pp.invalid}</p>;
  const p = parsed.data;
  const country = countryNames[p.cc.toUpperCase()]?.[locale] ?? p.country;
  const dest = { id: p.id, name: { sv: p.name, en: p.name }, country: { sv: country, en: p.country }, cc: p.cc.toUpperCase(), region: "custom" as const, lat: p.lat, lon: p.lon, tags: [], population: null, custom: true };
  const nearest = destinations.map((d) => ({ d, km: haversineKm(dest, d) })).sort((a, b) => a.km - b.km).slice(0, 3);
  const inTrip = !!trip?.stops.some((s) => s.destinationId === p.id);
  const nf = (n: number) => n.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB");

  return (
    <article className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-8">
      <p className="meta flex items-center gap-2 text-signal"><MapPin className="size-3.5" aria-hidden /> {pp.kicker}</p>
      <h1 className="mt-3 font-serif text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] text-night">{p.name}</h1>
      <p className="mt-2 text-lg text-muted">{country}</p>
      <div className="mt-10 grid gap-10 md:grid-cols-12">
        <div className="md:col-span-7">
          <p className="max-w-xl border-l-2 border-sand pl-4 text-ink/85">{pp.note}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {trip && !inTrip && (
              <button
                onClick={() => {
                  tripActions.addCustomStop(trip.id, { id: p.id, name: p.name, country: p.country, cc: dest.cc, lat: p.lat, lon: p.lon });
                  toast(pp.added(p.name, trip.name), { actionLabel: t.discover.viewTrip, action: () => router.push(`/app/trips/${trip.id}`) });
                }}
                className="inline-flex items-center gap-2 rounded-full bg-rail px-5 py-3 text-sm font-medium text-white hover:bg-forest-dark"
              >
                <Plus className="size-4" aria-hidden /> {pp.add(trip.name)}
              </button>
            )}
            {inTrip && trip && <Link href={`/app/trips/${trip.id}`} className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm text-night">{t.discover.inTrip(trip.name)}</Link>}
          </div>
          <section className="mt-10">
            <h2 className="font-serif text-2xl text-night">{t.guide.stay}</h2>
            <div className="mt-3 flex flex-wrap gap-3">
              {stayLinks(dest, { adults: trip?.travellers }).map((l) => (
                <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-night hover:border-night">{l.label} <ExternalLink className="size-3.5" aria-hidden /></a>
              ))}
              {operators[dest.cc] && (
                <a href={operators[dest.cc].url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-night hover:border-night">{operators[dest.cc].name} <ExternalLink className="size-3.5" aria-hidden /></a>
              )}
              <a href={mapLink(dest).url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-night hover:border-night">Google Maps <ExternalLink className="size-3.5" aria-hidden /></a>
            </div>
            <p className="mt-2 text-xs text-muted">{t.guide.stayNote}</p>
          </section>
          <section className="mt-10">
            <h2 className="font-serif text-2xl text-night">{pp.nearest}</h2>
            <ul className="mt-4 grid grid-cols-3 gap-4">
              {nearest.map(({ d, km }) => (
                <li key={d.id}>
                  <Link href={`/app/discover/${d.id}`} className="group block">
                    <Photo id={d.id} alt={d.name[locale]} className="[&>div]:aspect-[4/3] [&>div]:rounded-md" sizes="200px" />
                    <p className="mt-2 font-serif text-lg text-night group-hover:text-signal">{d.name[locale]} <ArrowRight className="inline size-3.5" aria-hidden /></p>
                    <p className="text-xs text-muted">≈ {nf(Math.round(km / 10) * 10)} km</p>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted">{t.guide.nearbyNote}</p>
          </section>
        </div>
        <aside className="md:col-span-5">
          <TripMap locale={locale} points={[{ lat: p.lat, lon: p.lon, label: p.name }]} interactive={false} ariaLabel={p.name} className="aspect-[4/3] w-full rounded-md border border-line" />
          <p className="mt-2 text-xs text-muted">{pp.source}</p>
        </aside>
      </div>
    </article>
  );
}
