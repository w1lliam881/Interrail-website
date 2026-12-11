"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowRight, Info, Moon, SlidersHorizontal, Ticket, TrainFront, TriangleAlert } from "lucide-react";
import { formatCurrency, useI18n } from "@/i18n/provider";
import { countryNames, destinationById, destinations } from "@/features/destinations/data";
import { dLine, dName } from "@/features/destinations/util";
import { journeyById, journeys } from "@/features/journeys/journeys";
import { useTrips } from "@/features/trips/store";
import { latestTrip } from "@/features/trips/select";
import { createTripFromStops } from "@/features/trips/compose";
import { reservationEstimate } from "@/features/trips/estimate";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { StatusTag } from "@/components/ui/status-tag";
import { Kicker } from "@/components/ui/kicker";
import { Button, LinkButton } from "@/components/ui/button";
import { useHours } from "@/components/trips/route-insights";
import { browseCurrency, journeyBudget, journeyFacts, useJourneyFacts } from "./use-journey";
import { JourneyNumbers, useAudience } from "./journey-meta";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[var(--map-land)]" aria-busy="true" />,
});

const LEVELS = ["budget", "normal", "comfort"] as const;

export function JourneyDetail({ id }: { id: string }) {
  const { t, locale } = useI18n();
  const j = t.journeys;
  const router = useRouter();
  const hours = useHours();
  const audience = useAudience();
  const journey = journeyById[id];
  const f = useJourneyFacts(journey);
  const trips = useTrips();
  const home = trips?.length ? latestTrip(trips).originId : "stockholm";
  const [origin, setOrigin] = useState<string | null>(null);
  const from = origin ?? home;
  const origins = useMemo(() => [...destinations].sort((a, b) => a.country[locale].localeCompare(b.country[locale], locale) || a.name[locale].localeCompare(b.name[locale], locale)), [locale]);
  const cur = browseCurrency(locale);
  const money = (n: number) => formatCurrency(n, cur, locale);
  const budget = Object.fromEntries(LEVELS.map((l) => [l, journeyBudget(journey, l, cur)])) as Record<(typeof LEVELS)[number], number>;

  const pts = journey.stops.map((s) => {
    const d = destinationById[s.id];
    return { lat: d.lat, lon: d.lon, label: dName(d, locale), sub: t.story.nights(s.nights) };
  });
  const legs = f.metrics.legs.map((l) => ({ label: l.status === "estimated" ? "?" : hours(l.minutes[0], l.minutes[1]).replace("≈ ", ""), night: l.night, rough: l.status === "estimated" }));
  const others = journeys.filter((x) => x.id !== id && x.style.some((s) => journey.style.includes(s))).slice(0, 3);
  const customise = `/app/trips/new?countries=${f.countries.join(",")}&nights=${f.nights}`;
  // Day 1 is the arrival at the first stop; each stop starts the day the previous one ends.
  const arrival = journey.stops.reduce<number[]>((a, s, i) => [...a, i === 0 ? 1 : a[i - 1] + journey.stops[i - 1].nights], []);
  const last = journey.stops[journey.stops.length - 1];

  const use = () => {
    const tripId = createTripFromStops({ name: journey.title[locale], originId: from, stops: journey.stops.map((s) => ({ destinationId: s.id, nights: s.nights })), locale });
    toast(j.created(journey.title[locale]));
    router.push(`/app/trips/${tripId}`);
  };

  return (
    <article>
      <header className="relative h-[72svh] min-h-[520px] overflow-hidden bg-deep text-white">
        <Photo id={journey.cover} alt={journey.title[locale]} priority sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} />
        <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/45 to-deep/10" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-12 sm:px-8 md:pb-16">
          <Link href="/app/journeys" className="mb-auto mt-6 inline-flex items-center gap-1.5 self-start rounded-full bg-deep/50 px-3.5 py-2 text-sm text-white backdrop-blur hover:bg-deep/70"><ArrowLeft className="size-4" aria-hidden /> {j.back}</Link>
          <Kicker tone="light">{f.countries.map((c) => countryNames[c][locale]).join(" · ")}</Kicker>
          <h1 className="mt-4 max-w-4xl font-serif text-[clamp(2.2rem,7vw,5.5rem)] leading-[0.95] [overflow-wrap:break-word]">{journey.title[locale]}</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/90">{journey.intro[locale]}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <LinkButton href="#use" variant="light" size="lg">{j.use} <ArrowDown className="size-4" aria-hidden /></LinkButton>
            <Link href={customise} className="inline-flex items-center gap-2 text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-white"><SlidersHorizontal className="size-4" aria-hidden /> {j.customise}</Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        {/* The journey in numbers */}
        <dl className="grid grid-cols-2 border-b border-line py-6 sm:grid-cols-3 lg:grid-cols-5">
          {[
            [j.factNights, j.nights(f.nights)],
            [j.factPlaces, String(journey.stops.length)],
            [j.factCountries, String(f.countries.length)],
            [j.factTrain, hours(f.railMin[0], f.railMin[1])],
            [j.factBudget, `≈ ${money(budget.normal)}`, j.factBudgetSub],
          ].map(([k, v, sub]) => (
            <div key={k} className="py-2 pr-4">
              <dt className="meta text-muted">{k}</dt>
              <dd className="mt-1 font-serif text-2xl text-night">{v}</dd>
              {sub && <dd className="text-xs text-muted">{sub}</dd>}
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 border-b border-line py-4">
          <span className="meta text-muted">{j.factStyle}</span>
          <ul className="flex flex-wrap gap-1.5">
            {journey.style.map((s) => <li key={s} className="rounded-full border border-line-strong px-2.5 py-0.5 text-xs text-night">{j.styles[s]}</li>)}
          </ul>
          <p className="text-ink">{audience(journey.style)}</p>
        </div>

        {/* Day by day, with the map beside it */}
        <div className="mt-14 grid gap-12 lg:grid-cols-12">
          <section className="lg:col-span-6" aria-labelledby="days-h">
            <Kicker no={1}>{j.route}</Kicker>
            <h2 id="days-h" className="mt-4 font-serif text-4xl text-night">{j.daysTitle}</h2>
            <p className="mt-3 max-w-xl text-ink">{j.daysBody}</p>

            <ol className="mt-8">
              {journey.stops.map((s, i) => {
                const d = destinationById[s.id];
                const leg = i > 0 ? f.metrics.legs[i - 1] : null;
                return (
                  <li key={s.id}>
                    {leg && (
                      <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 border-l border-dashed border-line-strong py-4 pl-7 text-xs ${leg.status === "estimated" ? "text-signal" : "text-muted"}`}>
                        {leg.status === "estimated" ? <TriangleAlert className="size-3.5" aria-hidden /> : <TrainFront className="size-3.5" aria-hidden />}
                        <span className="font-mono text-night">{leg.status === "estimated" ? j.noRail : hours(leg.minutes[0], leg.minutes[1])}</span>
                        {leg.status !== "estimated" && leg.transfers > 0 && <span>· {j.transfers(leg.transfers)}</span>}
                        {leg.night && <span className="inline-flex items-center gap-1">· <Moon className="size-3" aria-hidden />{j.night}</span>}
                        {leg.reservation === "required" && <span className="inline-flex items-center gap-1">· <Ticket className="size-3" aria-hidden />{j.reservation}</span>}
                        <StatusTag status={leg.status} />
                      </p>
                    )}
                    <div className="relative border-l border-line-strong pb-2 pl-7">
                      <span className="absolute -left-[7px] top-0.5 size-3.5 rounded-full border-2 border-forest bg-bg" aria-hidden />
                      <p className="meta text-signal">{j.day(arrival[i])} · {t.story.nights(s.nights)}</p>
                      <div className="mt-2 flex items-start gap-4">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-serif text-2xl leading-tight text-night">
                            <Link href={`/app/discover/${s.id}`} className="hover:text-signal">{dName(d, locale)}</Link>
                          </h3>
                          <p className="text-sm text-muted">{d.country[locale]}</p>
                          {dLine(d, locale) && <p className="mt-2 text-ink">{dLine(d, locale)}</p>}
                        </div>
                        <Photo id={s.id} alt="" className="size-20 shrink-0 [&>div]:rounded-sm sm:size-24" sizes="96px" />
                      </div>
                    </div>
                  </li>
                );
              })}
              <li className="relative pl-7 pt-4">
                <span className="absolute -left-[7px] top-5 size-3.5 rounded-full bg-forest" aria-hidden />
                <p className="meta text-signal">{j.end(arrival[arrival.length - 1] + last.nights, dName(destinationById[last.id], locale))}</p>
                <p className="mt-1 text-sm text-muted">{j.endBody}</p>
              </li>
            </ol>

            {journey.note && (
              <p role="note" className="mt-8 flex gap-2 rounded-md border border-line bg-paper p-4 text-sm text-ink"><Info className="mt-0.5 size-4 shrink-0 text-sand" aria-hidden />{journey.note[locale]}</p>
            )}
            {f.estimated > 0 && !journey.note && <p className="mt-6 text-sm text-signal">{j.estimated(f.estimated)}</p>}
            <p className="mt-4 text-xs text-muted">{t.engine.legend}</p>
          </section>

          <div className="order-first lg:order-none lg:col-span-6">
            <div className="h-[48svh] min-h-[320px] overflow-hidden rounded-md border border-line lg:sticky lg:top-24 lg:h-[calc(100svh-8rem)]">
              <TripMap locale={locale} points={pts} legs={legs} legGeometry={f.metrics.legs.map((l) => ({ coords: l.geometry, kind: l.status }))} ariaLabel={j.mapLabel(journey.title[locale])} legend={t.mapUi.legend} fitLabel={t.mapUi.fit} messages={t.mapUi} className="h-full w-full" />
            </div>
          </div>
        </div>

        {/* Estimated budget – the trip estimate's model, per person, without trains */}
        <section className="mt-20 grid gap-8 border-t border-line pt-12 lg:grid-cols-12" aria-labelledby="budget-h">
          <div className="lg:col-span-4">
            <Kicker no={2}>{j.factBudget}</Kicker>
            <h2 id="budget-h" className="mt-4 flex flex-wrap items-center gap-3 font-serif text-4xl text-night">{j.budgetTitle} <StatusTag status="estimated" /></h2>
            <p className="mt-3 text-ink">{j.budgetBody}</p>
          </div>
          <div className="lg:col-span-8">
            <dl className="grid divide-y divide-line border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {LEVELS.map((l) => (
                <div key={l} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 py-4 sm:block sm:px-6 sm:py-5 sm:first:pl-0">
                  <dt className="meta text-muted">{t.budget.levels[l]}</dt>
                  <dd className="whitespace-nowrap text-right font-serif text-2xl text-night sm:mt-2 sm:text-left sm:text-3xl">≈ {money(budget[l])}</dd>
                  <dd className="col-span-2 text-right font-mono text-xs text-muted sm:mt-1 sm:text-left">{j.perDay(money(Math.round(budget[l] / f.nights)))}</dd>
                </div>
              ))}
            </dl>
            {f.reservations > 0 && <p className="mt-4 flex gap-2 text-sm text-ink"><Ticket className="mt-0.5 size-4 shrink-0 text-sand" aria-hidden />{j.budgetReservations(f.reservations, money(reservationEstimate(cur)))}</p>}
            <p className="mt-3 text-xs text-muted">{j.budgetNote}</p>
          </div>
        </section>

        {/* Use it */}
        <section id="use" className="mt-16 scroll-mt-24 rounded-lg border border-line bg-paper p-6 text-night md:p-10" aria-labelledby="use-h">
          <Kicker no={3}>{j.useTitle}</Kicker>
          <h2 id="use-h" className="mt-4 font-serif text-3xl md:text-4xl">{journey.title[locale]}</h2>
          <p className="mt-2 max-w-2xl text-ink">{j.useBody}</p>
          <div className="mt-6 flex flex-wrap items-end gap-4">
            <label className="block text-sm text-muted">{j.from}
              <select value={from} onChange={(e) => setOrigin(e.target.value)} className="mt-1.5 block h-11 w-64 max-w-full rounded-md border border-line bg-surface px-3 text-night">
                {origins.map((d) => <option key={d.id} value={d.id}>{d.name[locale]} – {d.country[locale]}</option>)}
              </select>
            </label>
            <Button onClick={use}>{j.use} <ArrowRight className="size-4" aria-hidden /></Button>
            <LinkButton href={customise} variant="secondary"><SlidersHorizontal className="size-4" aria-hidden /> {j.customise}</LinkButton>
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
                    <JourneyNumbers journey={x} f={journeyFacts(x)} className="mt-2" />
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
