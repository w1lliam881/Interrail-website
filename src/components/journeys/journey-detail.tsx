"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Info, Moon, SlidersHorizontal, TrainFront, TriangleAlert } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { countryNames, destinationById, destinations } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { journeyById, journeys } from "@/features/journeys/journeys";
import { useTrips } from "@/features/trips/store";
import { latestTrip } from "@/features/trips/select";
import { createTripFromStops } from "@/features/trips/compose";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { StatusTag } from "@/components/ui/status-tag";
import { useHours } from "@/components/trips/route-insights";
import { useJourneyFacts } from "./use-journey";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[var(--map-land)]" aria-busy="true" />,
});

export function JourneyDetail({ id }: { id: string }) {
  const { t, locale } = useI18n();
  const j = t.journeys;
  const router = useRouter();
  const hours = useHours();
  const journey = journeyById[id];
  const f = useJourneyFacts(journey);
  const trips = useTrips();
  const home = trips?.length ? latestTrip(trips).originId : "stockholm";
  const [origin, setOrigin] = useState<string | null>(null);
  const from = origin ?? home;
  const origins = useMemo(() => [...destinations].sort((a, b) => a.country[locale].localeCompare(b.country[locale], locale) || a.name[locale].localeCompare(b.name[locale], locale)), [locale]);
  const pts = journey.stops.map((s) => {
    const d = destinationById[s.id];
    return { lat: d.lat, lon: d.lon, label: dName(d, locale), sub: t.story.nights(s.nights) };
  });
  const legs = f.metrics.legs.map((l) => ({ label: l.status === "estimated" ? "?" : hours(l.minutes[0], l.minutes[1]).replace("≈ ", ""), night: l.night, rough: l.status === "estimated" }));
  const others = journeys.filter((x) => x.id !== id && x.style.some((s) => journey.style.includes(s))).slice(0, 3);
  const customise = `/app/trips/new?countries=${f.countries.join(",")}&nights=${f.nights}`;

  const use = () => {
    const tripId = createTripFromStops({ name: journey.title[locale], originId: from, stops: journey.stops.map((s) => ({ destinationId: s.id, nights: s.nights })), locale });
    toast(j.created(journey.title[locale]));
    router.push(`/app/trips/${tripId}`);
  };

  return (
    <article>
      <header className="relative h-[72svh] min-h-[480px] overflow-hidden text-white">
        <Photo id={journey.cover} alt={journey.title[locale]} priority sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} />
        <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/45 to-deep/10" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-12 sm:px-8 md:pb-16">
          <Link href="/app/journeys" className="mb-auto mt-6 inline-flex items-center gap-1.5 self-start rounded-full bg-deep/40 px-3.5 py-2 text-sm text-white backdrop-blur hover:bg-deep/60"><ArrowLeft className="size-4" aria-hidden /> {j.back}</Link>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#eadfcb]">{f.countries.map((c) => countryNames[c][locale]).join(" · ")}</p>
          <h1 className="mt-3 max-w-4xl font-serif text-[clamp(2.2rem,7vw,5.5rem)] leading-[0.95] [overflow-wrap:break-word]">{journey.title[locale]}</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/85">{journey.intro[locale]}</p>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <dl className="grid grid-cols-2 border-b border-line py-6 sm:grid-cols-5">
          {[
            [j.factNights, j.nights(f.nights)],
            [j.factPlaces, String(journey.stops.length)],
            [j.factCountries, String(f.countries.length)],
            [j.factTrain, hours(f.railMin[0], f.railMin[1])],
            [j.factStyle, journey.style.map((s) => j.styles[s]).join(", ")],
          ].map(([k, v]) => (
            <div key={k} className="py-2 pr-4">
              <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{k}</dt>
              <dd className="mt-1 font-serif text-2xl text-night">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-12 grid gap-12 lg:grid-cols-12">
          <section className="lg:col-span-5" aria-labelledby="route-h">
            <h2 id="route-h" className="font-serif text-3xl text-night">{j.route}</h2>
            <ol className="mt-6 border-l border-line pl-6">
              {journey.stops.map((s, i) => {
                const d = destinationById[s.id];
                const leg = i > 0 ? f.metrics.legs[i - 1] : null;
                return (
                  <li key={s.id} className="relative pb-6">
                    {leg && (
                      <p className={`-mt-1 mb-3 flex flex-wrap items-center gap-x-2 text-xs ${leg.status === "estimated" ? "text-signal" : "text-muted"}`}>
                        {leg.status === "estimated" ? <TriangleAlert className="size-3.5" aria-hidden /> : <TrainFront className="size-3.5" aria-hidden />}
                        {leg.status === "estimated" ? j.noRail : hours(leg.minutes[0], leg.minutes[1])}
                        {leg.status !== "estimated" && leg.transfers > 0 && <span>· {j.transfers(leg.transfers)}</span>}
                        {leg.night && <span className="inline-flex items-center gap-1 text-sand"><Moon className="size-3" aria-hidden />{j.night}</span>}
                        <StatusTag status={leg.status} />
                      </p>
                    )}
                    <span className="absolute -left-[31px] top-[1.15rem] size-3 rounded-full border-2 border-deep bg-rail" aria-hidden />
                    <Link href={`/app/discover/${s.id}`} className="group flex items-center gap-4">
                      <Photo id={s.id} alt="" className="size-16 shrink-0 [&>div]:rounded-sm" sizes="64px" />
                      <span>
                        <span className="block font-serif text-2xl text-night group-hover:text-signal">{dName(d, locale)}</span>
                        <span className="text-sm text-muted">{d.country[locale]} · {t.story.nights(s.nights)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
            {journey.note && (
              <p role="note" className="mt-2 flex gap-2 rounded-md border border-sand/40 bg-paper p-4 text-sm text-ink"><Info className="mt-0.5 size-4 shrink-0 text-sand" aria-hidden />{journey.note[locale]}</p>
            )}
            {f.estimated > 0 && !journey.note && <p className="mt-2 text-sm text-signal">{j.estimated(f.estimated)}</p>}
            <p className="mt-4 text-xs text-muted">{t.engine.legend}</p>
          </section>

          <div className="lg:col-span-7">
            <div className="h-[56svh] min-h-[360px] overflow-hidden rounded-md border border-line lg:sticky lg:top-32">
              <TripMap locale={locale} points={pts} legs={legs} legGeometry={f.metrics.legs.map((l) => ({ coords: l.geometry, kind: l.status }))} ariaLabel={j.mapLabel(journey.title[locale])} legend={t.mapUi.legend} fitLabel={t.mapUi.fit} messages={t.mapUi} className="h-full w-full" />
            </div>
          </div>
        </div>

        <section className="mt-16 rounded-md bg-ivory p-6 text-[#1f2a33] md:p-10" aria-labelledby="use-h">
          <h2 id="use-h" className="font-serif text-3xl md:text-4xl">{j.useTitle}</h2>
          <p className="mt-2 max-w-2xl text-[#3d4852]">{j.useBody}</p>
          <div className="mt-6 flex flex-wrap items-end gap-4">
            <label className="block text-sm text-[#4a5560]">{j.from}
              <select value={from} onChange={(e) => setOrigin(e.target.value)} className="mt-1.5 block w-64 rounded-md border border-[#c9bba4] bg-white px-3 py-2.5 text-[#1f2a33] [color-scheme:light]">
                {origins.map((d) => <option key={d.id} value={d.id}>{d.name[locale]} – {d.country[locale]}</option>)}
              </select>
            </label>
            <button onClick={use} className="inline-flex items-center gap-2 rounded-full bg-rail px-6 py-3 font-medium text-white hover:bg-forest-dark">{j.use} <ArrowRight className="size-4" aria-hidden /></button>
            <Link href={customise} className="inline-flex items-center gap-2 rounded-full border border-[#1f2a33]/30 px-5 py-3 text-sm font-medium hover:border-[#1f2a33]"><SlidersHorizontal className="size-4" aria-hidden /> {j.customise}</Link>
          </div>
        </section>

        {others.length > 0 && (
          <section className="mt-20 pb-24" aria-labelledby="more-h">
            <h2 id="more-h" className="font-serif text-3xl text-night">{j.more}</h2>
            <ul className="mt-6 grid gap-8 sm:grid-cols-3">
              {others.map((x) => (
                <li key={x.id}>
                  <Link href={`/app/journeys/${x.id}`} className="group block">
                    <Photo id={x.cover} alt="" className="[&>div]:aspect-[4/3] [&>div]:rounded-md" sizes="33vw" />
                    <p className="mt-3 font-serif text-2xl text-night group-hover:text-signal">{x.title[locale]}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
