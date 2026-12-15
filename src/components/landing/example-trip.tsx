"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, TrainFront } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { dCountry, dName } from "@/features/destinations/util";
import { buildRoute } from "@/features/trips/route";
import { createSampleTrip, sampleRoute } from "@/features/trips/sample";
import { evaluate } from "@/features/rail/engine";
import { planningSchema, type Trip } from "@/features/trips/schema";
import { useHours } from "@/components/trips/route-insights";
import { Kicker } from "@/components/ui/kicker";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[var(--map-land)]" aria-busy="true" />,
});

/** The landing page's sample route as a self-contained (never saved) trip, so it is built by the same rules as a real one. */
const sampleTrip: Trip = {
  planning: planningSchema.parse({ roundTrip: false }),
  id: "sample",
  name: "",
  startDate: "2027-06-28",
  originId: sampleRoute.originId,
  budget: 0,
  currency: "SEK",
  preferences: [],
  stops: sampleRoute.stops.map((s, i) => ({ id: String(i), note: "", ...s })),
  isSample: true,
  trainDetails: [],
  pass: null,
  expenses: [],
  bookings: [],
  travellers: 1,
  savedRoutes: [],
  stays: [],
  activities: [],
  customPlaces: [],
  createdAt: "",
  updatedAt: "",
};

/**
 * 05 · One concrete trip, explored before planning: a departure-board itinerary and the route on the map, in sync.
 * Leg times come from the curated rail network and are labelled indicative – never presented as timetables.
 */
export function ExampleTrip() {
  const { t, locale } = useI18n();
  const e = t.landing.example;
  const router = useRouter();
  const hours = useHours();
  const route = useMemo(() => buildRoute(sampleTrip), []);
  const metrics = useMemo(() => evaluate(route.map((p) => p.destination.id)), [route]);
  const [active, setActive] = useState(0);

  const points = useMemo(() => route.map((p) => ({ lat: p.destination.lat, lon: p.destination.lon, label: dName(p.destination, locale) })), [route, locale]);
  const legGeometry = useMemo(() => metrics.legs.map((l) => ({ coords: l.geometry, kind: l.status })), [metrics]);
  const stops = route.length - 1;
  const nights = route.reduce((a, p) => a + p.nights, 0);
  const countries = new Set(route.slice(1).map((p) => p.destination.cc)).size;
  const known = metrics.legs.filter((l) => l.status !== "estimated");
  const train = hours(known.reduce((a, l) => a + l.minutes[0], 0), known.reduce((a, l) => a + l.minutes[1], 0));

  const use = () => router.push(`/app/trips/${createSampleTrip(locale)}`);

  return (
    <section className="bg-deep text-ivory" aria-labelledby="example-h">
      {/* One map, placed by the grid: between the facts and the itinerary on phones, a sticky column on desktop. */}
      <div className="mx-auto grid max-w-7xl gap-x-14 px-4 py-20 sm:px-8 md:py-28 lg:grid-cols-12">
        <div className="lg:col-span-5 lg:row-start-1">
          <Kicker no={5} tone="light">{e.kicker}</Kicker>
          <h2 id="example-h" className="mt-4 font-serif text-[clamp(2rem,4.2vw,3.5rem)] leading-[1.04]">{e.title(stops)}</h2>
          <p className="mt-4 text-lg text-ivory/85">{e.body}</p>

          <dl className="mt-8 grid grid-cols-[repeat(3,minmax(0,1fr))_auto] gap-x-3 border-y border-ivory/20 py-4">
            {[
              [e.facts.nights, String(nights)],
              [e.facts.stops, String(stops)],
              [e.facts.countries, String(countries)],
              [e.facts.train, train.replace("≈ ", "")],
            ].map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="meta text-cream/80">{k}</dt>
                <dd className="mt-1 whitespace-nowrap font-serif text-2xl leading-tight sm:text-3xl">{v}</dd>
              </div>
            ))}
          </dl>

        </div>

        <div className="mt-8 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <div className="h-[46svh] min-h-[300px] overflow-hidden rounded-lg lg:sticky lg:top-24 lg:h-[min(44rem,calc(100svh-8rem))]">
            <TripMap locale={locale} points={points} legGeometry={legGeometry} focus={active} onSelect={setActive} interactive={false} ariaLabel={e.mapLabel} approxLabel={e.approx} className="h-full w-full" />
          </div>
        </div>

        <div className="lg:col-span-5 lg:row-start-2">
          <ol className="mt-8">
            {route.map((p, i) => {
              const leg = i > 0 ? metrics.legs[i - 1] : null;
              const on = active === i;
              return (
                <li key={p.destination.id}>
                  {leg && (
                    <p className="flex items-center gap-2 py-1.5 pl-[3.25rem] text-xs text-ivory/70">
                      <TrainFront className="size-3.5" aria-hidden />
                      {leg.status === "estimated" ? t.journeys.noRail : hours(leg.minutes[0], leg.minutes[1])}
                      {leg.night && <span>· {t.journeys.night}</span>}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    aria-pressed={on}
                    className={cn("grid w-full grid-cols-[2.5rem_1fr_auto] items-center gap-3 rounded-md px-2 py-2.5 text-left transition-colors", on ? "bg-ivory/10" : "hover:bg-ivory/5")}
                  >
                    <span className={cn("grid size-7 place-items-center rounded-full border font-mono text-[11px] transition-colors", on ? "border-clay bg-clay text-deep" : "border-ivory/40 text-ivory/80")}>
                      {String(i).padStart(2, "0")}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-serif text-xl">{dName(p.destination, locale)}</span>
                      <span className="meta block truncate text-cream/75">{dCountry(p.destination, locale)}{i === 0 ? ` · ${e.depart}` : ` · ${t.story.nights(p.nights)}`}</span>
                    </span>
                    <span className="font-mono text-xs uppercase tracking-wider text-ivory/75">{formatDate(p.arrival, locale, { day: "numeric", month: "short" })}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Button variant="light" onClick={use} className="group">
              {e.use} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Button>
          </div>
          <p className="mt-4 max-w-md text-xs leading-relaxed text-ivory/70">{e.note}</p>
        </div>

      </div>
    </section>
  );
}
