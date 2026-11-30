"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Plus } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { dCountry, dLine, dName } from "@/features/destinations/util";
import { themes } from "@/features/destinations/themes";
import { neighbours } from "@/features/rail/network";
import { tripActions, useTrips } from "@/features/trips/store";
import { latestTrip } from "@/features/trips/select";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { useHours } from "@/components/trips/route-insights";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false });

export function DestinationPage({ id }: { id: string }) {
  const { t, locale } = useI18n();
  const dc = t.discover;
  const router = useRouter();
  const hours = useHours();
  const d = destinationById[id];
  const trips = useTrips();
  const trip = trips?.length ? latestTrip(trips) : null;
  const inTrip = !!trip?.stops.some((s) => s.destinationId === id);
  const near = neighbours(id);
  const partOf = themes.filter((th) => th.destinations.includes(id));
  const name = dName(d, locale);

  return (
    <article>
      <header className="relative h-[72svh] min-h-[480px] overflow-hidden text-white">
        <Photo id={id} alt={name} priority sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} caption={name} />
        <div className="absolute inset-0 bg-gradient-to-t from-night via-night/30 to-night/10" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-between px-4 pb-12 pt-6 sm:px-8 md:pb-16">
          <Link href="/app/discover" className="inline-flex items-center gap-1.5 self-start text-sm text-white/80 hover:text-white">
            <ArrowLeft className="size-4" aria-hidden /> {dc.back}
          </Link>
          <div>
            <p className="text-sand">{dCountry(d, locale)}</p>
            <h1 className="mt-1 font-serif text-[clamp(3rem,9vw,7rem)] leading-[0.9]">{name}</h1>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-8 md:grid-cols-12 md:py-20">
        <div className="md:col-span-7">
          <p className="font-serif text-3xl italic leading-snug text-night md:text-4xl">{dLine(d, locale)}</p>
          <p className="mt-6 flex flex-wrap gap-2">
            {d.tags.map((tg) => (
              <span key={tg} className="rounded-full border border-line px-3 py-1 text-sm text-ink/80">{t.tags[tg]}</span>
            ))}
          </p>

          <div className="mt-10">
            {trip ? (
              inTrip ? (
                <Link href={`/app/trips/${trip.id}`} className="inline-flex items-center gap-2 rounded-full border border-night/20 px-5 py-3 text-sm font-medium text-night hover:border-night">
                  <Check className="size-4 text-sage" aria-hidden /> {dc.inTrip(trip.name)}
                </Link>
              ) : (
                <button
                  onClick={() => {
                    tripActions.addStop(trip.id, id);
                    toast(dc.added(name, trip.name), { actionLabel: dc.viewTrip, action: () => router.push(`/app/trips/${trip.id}`) });
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-signal px-5 py-3 text-sm font-medium text-white hover:bg-[#9c3f1e]"
                >
                  <Plus className="size-4" aria-hidden /> {dc.addToTrip(trip.name)}
                </button>
              )
            ) : (
              <Link href={`/app/trips/new?add=${id}`} className="inline-flex items-center gap-2 rounded-full bg-signal px-5 py-3 text-sm font-medium text-white hover:bg-[#9c3f1e]">
                {dc.startTrip} <ArrowRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>

          {partOf.length > 0 && (
            <div className="mt-14">
              <h2 className="text-sm text-muted">{dc.inThemes}</h2>
              <ul className="mt-3 space-y-2">
                {partOf.map((th) => (
                  <li key={th.id}>
                    <Link href="/app/discover" className="font-serif text-2xl text-night hover:text-signal">{th.title[locale]}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <aside className="md:col-span-5">
          <TripMap locale={locale} points={[{ lat: d.lat, lon: d.lon, label: name }]} interactive={false} ariaLabel={name} className="aspect-[4/3] w-full rounded-sm border border-line" />
          <h2 className="mt-10 font-serif text-2xl text-night">{dc.fromHere}</h2>
          {near.length === 0 ? (
            <p className="mt-3 text-sm text-ink/75">{dc.fromHereNone}</p>
          ) : (
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {near.map(({ id: nid, edge }) => (
                <li key={nid}>
                  <Link href={`/app/discover/${nid}`} className="group flex items-center gap-4 py-3">
                    <Photo id={nid} alt="" className="size-12 shrink-0 [&>div]:rounded-sm" sizes="48px" />
                    <span className="flex-1 font-serif text-xl text-night group-hover:text-signal">{dName(destinationById[nid], locale)}</span>
                    <span className="text-right text-sm text-muted">
                      {hours(edge.minutes[0], edge.minutes[1])}
                      <span className="block text-xs">{edge.transfers === 0 ? t.engine.direct : t.engine.changes(edge.transfers)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted">{t.engine.legend}</p>
        </aside>
      </div>
    </article>
  );
}
