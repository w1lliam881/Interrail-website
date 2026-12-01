"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo } from "react";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import { haversineKm } from "@/features/route/distance";
import { demo } from "@/features/demo/store";
import { gemById, gems } from "@/features/demo/content/gems";
import { monthRanges, priceSymbol } from "@/features/explore/meta";
import { AddToTripButton, SaveButton, SendToGroupButton, ShareButton } from "@/components/actions/item-actions";
import { Photo } from "@/components/ui/photo";
import { StatusTag } from "@/components/ui/status-tag";
import { cn } from "@/lib/utils";
import { GemCard } from "./gem-card";
import { detailCopy, exploreCopy } from "./copy";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false, loading: () => <div className="h-full w-full bg-surface" aria-busy="true" /> });

export function GemPage({ id }: { id: string }) {
  const c = useCopy(detailCopy);
  const ec = useCopy(exploreCopy);
  const { t, locale } = useI18n();
  const g = gemById[id];
  const d = destinationById[g.destinationId];
  const ref = { kind: "gem" as const, id };
  useEffect(() => demo.pushRecent(`gem:${id}`), [id]);
  const nearby = useMemo(() => gems.filter((x) => x.id !== id).map((x) => ({ x, km: Math.round(haversineKm(g, x)) })).filter((x) => x.km <= 150).sort((a, b) => a.km - b.km).slice(0, 4), [g, id]);
  const nf = (n: number) => n.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB");
  const name = g.name[locale];

  const facts: [string, string, boolean][] = [
    [c.facts.category, ec.gemCategory[g.category], false],
    [c.facts.best, g.bestTime[locale], false],
    [c.facts.budget, `${priceSymbol(g.budget)} · ${g.budgetNote[locale]}`, true],
    [c.facts.station, g.station, false],
    [c.facts.distance, `≈ ${nf(g.distanceKm)} km`, true],
    [c.facts.hours, c.hours(g.hours), true],
  ];

  return (
    <article>
      <div className="mx-auto max-w-[1400px] px-4 pt-6 sm:px-6 lg:px-8">
        <Link href="/explore?topic=gems" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-night"><ArrowLeft className="size-4" aria-hidden /> {c.back}</Link>
      </div>
      <header className="mx-auto grid max-w-[1400px] gap-8 px-4 pt-6 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <div className="lg:col-span-7">
          <Photo id={g.photo} alt={g.photoShows ? g.photoShows[locale] : name} priority credit="below" creditLabel={t.photo.by} caption={g.photoShows?.[locale]} className="[&>div]:aspect-[4/3] [&>div]:rounded-sm" sizes="(max-width: 1024px) 100vw, 58vw" />
        </div>
        <div className="flex flex-col lg:col-span-5 lg:pt-6">
          <p className="text-sm text-signal">{c.gem} · {d ? `${d.name[locale]}, ${d.country[locale]}` : g.cc}</p>
          <h1 className="mt-3 font-serif text-5xl leading-[0.95] text-night md:text-6xl">{name}</h1>
          <p className="mt-6 text-lg leading-relaxed text-ink">{g.description[locale]}</p>
          <div className="mt-8 flex flex-wrap items-center gap-2">
            <AddToTripButton item={ref} variant="solid" className="rounded-md" />
            <SaveButton item={ref} label />
            <ShareButton item={ref} />
            <SendToGroupButton item={ref} />
          </div>
          <p className="meta mt-auto pt-8 text-muted">{c.fictional}</p>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <dl className="mt-12 grid grid-cols-2 border-y border-line md:grid-cols-3 xl:grid-cols-6">
          {facts.map(([k, v, est], i) => (
            <div key={k} className={cn("border-line py-5 pr-4", i % 2 === 1 && "border-l pl-4", "md:border-l md:pl-5", i % 3 === 0 && "md:border-l-0 md:pl-0 xl:border-l xl:pl-5", i === 0 && "xl:border-l-0 xl:pl-0")}>
              <dt className="meta text-muted">{k}</dt>
              <dd className="mt-1.5 text-night">{v}</dd>
              {est && <StatusTag status="estimated" className="mt-1" />}
            </div>
          ))}
        </dl>

        <div className="mt-14 grid gap-14 lg:grid-cols-12">
          <div className="space-y-14 lg:col-span-7">
            <section aria-labelledby="how-h">
              <h2 id="how-h" className="font-serif text-3xl text-night">{c.howTo}</h2>
              <p className="mt-4 text-lg leading-relaxed text-ink">{g.howTo[locale]}</p>
            </section>
            {g.tips.length > 0 && (
              <section aria-labelledby="tips-h">
                <h2 id="tips-h" className="font-serif text-3xl text-night">{c.tips}</h2>
                <ol className="mt-5 border-t border-line">
                  {g.tips.map((tip, i) => (
                    <li key={i} className="flex gap-5 border-b border-line py-4">
                      <span className="meta pt-1 text-signal">{String(i + 1).padStart(2, "0")}</span>
                      <p className="text-ink">{tip[locale]}</p>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            <section aria-labelledby="best-h">
              <p className="meta text-muted">{c.facts.best}</p>
              <div className="mt-3 grid grid-cols-12 gap-1" aria-hidden>
                {ec.monthsShort.map((m, i) => (
                  <div key={m} className="text-center">
                    <div className={cn("h-8 rounded-sm", g.months.includes(i + 1) ? "bg-rail" : "bg-surface")} />
                    <span className="meta mt-1 block text-[10px] text-muted">{m.slice(0, 1).toUpperCase()}</span>
                  </div>
                ))}
              </div>
              <p id="best-h" className="mt-2 text-sm text-ink first-letter:uppercase">{monthRanges(g.months, locale)}</p>
            </section>
          </div>

          <aside className="space-y-10 lg:col-span-5">
            <div className="aspect-[4/3] overflow-hidden rounded-sm border border-line">
              <TripMap locale={locale} points={[{ lat: g.lat, lon: g.lon, label: name, sub: g.station }]} interactive={false} ariaLabel={c.mapLabel(name)} className="h-full w-full" />
            </div>
            <Link href={`/explore?view=map&focus=gem:${id}`} className="inline-flex items-center gap-1.5 text-sm text-night underline decoration-line underline-offset-4 hover:decoration-signal"><MapPin className="size-4" aria-hidden /> {c.openMap}</Link>
            {d && (
              <section aria-labelledby="town-h" className="border-t border-line pt-6">
                <h2 id="town-h" className="meta text-muted">{c.town}</h2>
                <Link href={`/destinations/${d.id}`} className="group mt-3 grid grid-cols-[120px_1fr] gap-4">
                  <Photo id={d.id} alt="" className="aspect-[4/5] overflow-hidden rounded-sm" sizes="120px" />
                  <span>
                    <span className="block font-serif text-3xl leading-tight text-night group-hover:text-signal">{d.name[locale]}</span>
                    <span className="block text-sm text-muted">{d.country[locale]}</span>
                    {d.line && <span className="mt-2 line-clamp-3 block text-sm text-ink/85">{d.line[locale]}</span>}
                    <span className="mt-2 inline-flex items-center gap-1 text-sm text-signal">{ec.open} <ArrowRight className="size-3.5" aria-hidden /></span>
                  </span>
                </Link>
              </section>
            )}
          </aside>
        </div>

        {nearby.length > 0 && (
          <section className="mt-20 border-t border-line pb-20 pt-10" aria-labelledby="ng-h">
            <h2 id="ng-h" className="font-serif text-3xl text-night">{c.nearbyGems}</h2>
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
              {nearby.map(({ x, km }) => <li key={x.id}><GemCard gem={x} km={km} tall /></li>)}
            </ul>
          </section>
        )}
        {nearby.length === 0 && <div className="h-20" />}
      </div>
    </article>
  );
}
