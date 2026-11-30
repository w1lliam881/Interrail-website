"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { useTrips } from "@/features/trips/store";
import { buildRoute, routeDistanceKm, tripEndDate } from "@/features/trips/route";
import { createSampleTrip } from "@/features/trips/sample";
import { dName } from "@/features/destinations/util";
import type { Trip } from "@/features/trips/schema";
import { Photo } from "@/components/ui/photo";
import { Button, LinkButton } from "@/components/ui/button";
import { LineDiagram } from "./line-diagram";
import { SampleBadge } from "./sample-badge";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false });

export function latestTrip(trips: Trip[]) {
  return [...trips].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
}

export function TripHome() {
  const trips = useTrips();
  if (trips === null) return <div className="h-[70vh]" aria-busy="true" />;
  if (trips.length === 0) return <EmptyHome />;
  return <ActiveTrip trip={latestTrip(trips)} />;
}

function EmptyHome() {
  const { t, locale } = useI18n();
  const router = useRouter();
  return (
    <section className="relative min-h-[calc(100svh-3.5rem)] overflow-hidden text-white">
      <Photo id="hero-lagobianco" alt="Lago Bianco, Bernina" priority sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} />
      <div className="absolute inset-0 bg-gradient-to-t from-night via-night/50 to-night/10" aria-hidden />
      <div className="relative mx-auto flex min-h-[calc(100svh-3.5rem)] max-w-7xl flex-col justify-end px-4 pb-28 sm:px-8 md:pb-20">
        <p className="meta mb-4 text-sand">{t.app.empty.kicker}</p>
        <h1 className="max-w-3xl font-serif text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95]">{t.app.empty.title}</h1>
        <p className="mt-5 max-w-lg text-lg text-white/80">{t.app.empty.body}</p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <LinkButton href="/app/trips/new" variant="signal" size="lg">{t.app.empty.create} <ArrowRight className="size-4" aria-hidden /></LinkButton>
          <button onClick={() => router.push(`/app/trips/${createSampleTrip(locale)}`)} className="text-white/85 underline underline-offset-4 hover:text-white">
            {t.app.empty.sample}
          </button>
        </div>
        <p className="meta mt-10 text-white/50">{t.app.localNotice}</p>
      </div>
    </section>
  );
}

function ActiveTrip({ trip }: { trip: Trip }) {
  const { t, locale } = useI18n();
  const route = useMemo(() => buildRoute(trip), [trip]);
  const points = useMemo(() => route.map((p) => ({ lat: p.destination.lat, lon: p.destination.lon, label: dName(p.destination, locale) })), [route, locale]);
  const first = route[1]?.destination ?? route[0]?.destination;
  const days = Math.ceil((new Date(trip.startDate + "T00:00:00").getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
  const nights = trip.stops.reduce((a, s) => a + s.nights, 0);
  const km = Math.round(routeDistanceKm(route) / 10) * 10;

  return (
    <>
      <section className="relative h-[62svh] min-h-[420px] overflow-hidden text-white">
        {first && <Photo id={first.id} alt={dName(first, locale)} priority sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} caption={dName(first, locale)} />}
        <div className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/30 to-transparent" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-10 sm:px-8">
          <p className="meta flex flex-wrap items-center gap-2 text-sand">{t.app.home.next} · {t.app.home.inDays(days)} {trip.isSample && <SampleBadge light />}</p>
          <h1 className="mt-3 max-w-4xl font-serif text-[clamp(2.5rem,6vw,4.75rem)] leading-[0.98]">{trip.name}</h1>
          <p className="meta mt-4 flex flex-wrap gap-x-4 gap-y-1 text-white/75">
            <span>{formatDate(trip.startDate, locale, { day: "numeric", month: "short" })} – {formatDate(tripEndDate(trip), locale, { day: "numeric", month: "short", year: "numeric" })}</span>
            <span>{t.app.stats.stops(trip.stops.length)}</span>
            <span>{t.app.stats.nights(nights)}</span>
            {km > 0 && <span>{t.app.stats.km(km)}</span>}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <LinkButton href={`/app/trips/${trip.id}`} variant="signal">{t.app.home.openBuilder} <ArrowRight className="size-4" aria-hidden /></LinkButton>
            <Link href="/app/map" className="inline-flex h-11 items-center rounded-full border border-white/40 px-5 text-sm font-medium hover:bg-white/10">{t.app.home.openMap}</Link>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-8 md:grid-cols-12">
        <section className="md:col-span-5">
          <p className="meta mb-6 text-signal">{t.app.builder.route}</p>
          {trip.stops.length ? (
            <LineDiagram points={route} compact />
          ) : (
            <p className="text-ink/75">
              {t.app.home.noStops}{" "}
              <Link href={`/app/trips/${trip.id}`} className="underline decoration-signal underline-offset-4">{t.app.builder.add}</Link>
            </p>
          )}
        </section>
        <section className="md:col-span-7">
          <TripMap locale={locale} points={points} ariaLabel={trip.name} approxLabel={t.story.approx} className="h-[50svh] w-full border border-line md:h-[560px]" />
        </section>
      </div>
      {trip.isSample && <p className="mx-auto max-w-7xl px-4 text-sm text-muted sm:px-8">{t.sampleNote}</p>}
    </>
  );
}

export function TripsList() {
  const trips = useTrips();
  const { t, locale } = useI18n();
  const router = useRouter();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-night pb-5">
        <h1 className="font-serif text-5xl text-night">{t.app.trips.title}</h1>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => router.push(`/app/trips/${createSampleTrip(locale)}`)}>{t.app.trips.sample}</Button>
          <LinkButton href="/app/trips/new" variant="signal" size="sm">{t.app.trips.new}</LinkButton>
        </div>
      </div>
      {trips === null ? (
        <div className="h-40" aria-busy="true" />
      ) : trips.length === 0 ? (
        <p className="py-16 text-ink/70">{t.app.trips.none}</p>
      ) : (
        <>
          {(() => {
            const sorted = [...trips].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
            const [lead, ...rest] = sorted;
            const leadRoute = buildRoute(lead);
            const cover = leadRoute[1]?.destination ?? leadRoute[0]?.destination;
            const leadNights = lead.stops.reduce((a, s) => a + s.nights, 0);
            return (
              <>
                <Link href={`/app/trips/${lead.id}`} className="group relative mt-8 block h-[52svh] min-h-[360px] overflow-hidden rounded-sm text-white">
                  {cover && <Photo id={cover.id} alt={dName(cover, locale)} sizes="(max-width: 1024px) 100vw, 1024px" className="absolute inset-0" imgClassName="transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/30 to-transparent" aria-hidden />
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                    <p className="meta flex flex-wrap items-center gap-2 text-sand">
                      {formatDate(lead.startDate, locale, { day: "numeric", month: "short", year: "numeric" })} · {t.app.stats.stops(lead.stops.length)} · {t.app.stats.nights(leadNights)}
                      {lead.isSample && <SampleBadge light />}
                    </p>
                    <h2 className="mt-2 font-serif text-4xl leading-tight sm:text-5xl">{lead.name}</h2>
                    <p className="mt-2 truncate text-white/75">{leadRoute.map((p) => dName(p.destination, locale)).join(" → ")}</p>
                  </div>
                </Link>
                <ul className="mt-6">
                  {rest.map((trip) => {
                    const route = buildRoute(trip);
                    const nights = trip.stops.reduce((a, s) => a + s.nights, 0);
                    return (
                      <li key={trip.id} className="border-b border-line">
                        <Link href={`/app/trips/${trip.id}`} className="group grid gap-4 py-6 sm:grid-cols-[1fr_auto] sm:items-center">
                          <div>
                            <p className="meta flex flex-wrap items-center gap-2 text-muted">
                              {formatDate(trip.startDate, locale, { day: "numeric", month: "short", year: "numeric" })} · {t.app.stats.stops(trip.stops.length)} · {t.app.stats.nights(nights)}
                              {trip.isSample && <SampleBadge />}
                            </p>
                            <h2 className="mt-1 font-serif text-3xl text-night transition-colors group-hover:text-signal">{trip.name}</h2>
                            <p className="mt-1 truncate text-sm text-ink/70">{route.map((p) => dName(p.destination, locale)).join(" → ")}</p>
                          </div>
                          <div className="flex -space-x-3">
                            {route.slice(1, 6).map((p) => (
                              <Photo key={p.destination.id} id={p.destination.id} alt="" className="size-14 transition-transform group-hover:-translate-y-0.5 [&>div]:rounded-full [&>div]:ring-2 [&>div]:ring-bg" sizes="56px" />
                            ))}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </>
            );
          })()}
        </>
      )}
      <p className="meta mt-8 text-muted">{t.app.localNotice}</p>
    </div>
  );
}
