"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Search, TrainFront } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { countryNames, destinationById, destinations, type Destination, type Tag } from "@/features/destinations/data";
import { dLine, dName } from "@/features/destinations/util";
import { themes } from "@/features/destinations/themes";
import { neighbours } from "@/features/rail/network";
import { useSaved } from "@/features/saved/store";
import { Photo } from "@/components/ui/photo";
import { Kicker } from "@/components/ui/kicker";
import { Reveal } from "@/components/ui/reveal";
import { useHours } from "@/components/trips/route-insights";
import { EXPERIENCES, Explorer, type ExplorerQuery } from "@/components/discover/explorer";
import { cn } from "@/lib/utils";

/** Hand-picked places where the train itself is part of the story; everything else is one search away. */
const FEATURED = ["bergen", "lucerne", "porto", "ljubljana", "seville"];

/** A horizontal band of photos with varied heights – an editorial collection, not a grid of identical cards. */
function Collection({ title, items, onShowAll }: { title: string; items: Destination[]; onShowAll?: () => void }) {
  const { t, locale } = useI18n();
  if (!items.length) return null;
  return (
    <section className="mt-16 first:mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="font-serif text-3xl text-night md:text-4xl">{title}</h3>
        {onShowAll && (
          <a href="#hitta" onClick={onShowAll} className="group inline-flex items-center gap-1.5 text-sm text-night underline decoration-signal underline-offset-4">
            {t.discover.experiences.showAll} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </a>
        )}
      </div>
      <ul className="-mx-4 mt-6 flex snap-x items-end gap-4 overflow-x-auto px-4 pb-3 sm:-mx-8 sm:px-8">
        {items.map((d, i) => (
          <li key={d.id} className={cn("shrink-0 snap-start", i % 3 === 0 ? "w-64 sm:w-80" : "w-48 sm:w-60")}>
            <Link href={`/app/discover/${d.id}`} className="group block">
              <Photo id={d.id} alt={d.name[locale]} className={cn("[&>div]:rounded-md", i % 3 === 0 ? "[&>div]:aspect-[3/4]" : "[&>div]:aspect-[4/5]")} imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" sizes="320px" />
              <p className="mt-2 font-serif text-xl text-night transition-colors group-hover:text-signal">{d.name[locale]}</p>
              <p className="text-xs text-muted">{d.country[locale]}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Why a featured place works by train: how many places it links to directly, and the nearest of them. */
function RailFact({ id, className }: { id: string; className?: string }) {
  const { t, locale } = useI18n();
  const hours = useHours();
  const near = neighbours(id);
  if (!near.length) return null;
  const first = near[0];
  return (
    <p className={cn("mt-3 flex items-start gap-2 font-mono text-xs text-night", className)}>
      <TrainFront className="mt-px size-3.5 shrink-0 text-leaf" aria-hidden />
      <span>{t.discover.featured.direct(near.length)} · {t.discover.featured.nearest(dName(destinationById[first.id], locale), hours(first.edge.minutes[0], first.edge.minutes[1]))}</span>
    </p>
  );
}

export default function DiscoverPage() {
  const { t, locale } = useI18n();
  const dc = t.discover;
  const sub = dc.subnav;
  const saved = useSaved();
  const savedPlaces = saved.map((id) => destinationById[id]).filter((d): d is Destination => !!d && !d.custom);
  const [query, setQuery] = useState<ExplorerQuery>({});
  const [heroQ, setHeroQ] = useState("");
  const ask = (next: Omit<ExplorerQuery, "nonce">) => setQuery({ ...next, nonce: Date.now() });

  // Deep links from destination pages: /app/discover?tag=coast#hitta
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const tag = p.get("tag") as Tag | null;
    const cc = p.get("cc");
    if ((tag && EXPERIENCES.includes(tag)) || cc) ask({ tag: tag && EXPERIENCES.includes(tag) ? tag : undefined, cc: cc ?? undefined });
  }, []);

  const pick = (fn: (d: Destination) => boolean, n = 10) => destinations.filter(fn).sort((a, b) => (b.population ?? 0) - (a.population ?? 0)).slice(0, n);
  const c = dc.collections;
  const collections: [string, Destination[], Tag | null][] = [
    [c.mountains, pick((d) => d.tags.includes("mountains")), "mountains"],
    [c.coast, pick((d) => d.tags.includes("coast")), "coast"],
    [c.scenic, pick((d) => d.tags.includes("scenic")), "scenic"],
    [c.gems, destinations.filter((d) => (d.population ?? 0) > 0 && (d.population ?? 0) < 120_000).sort((a, b) => a.name[locale].localeCompare(b.name[locale], locale)).slice(0, 12), null],
    [c.food, pick((d) => d.tags.includes("food")), "food"],
  ];
  const countries = useMemo(() => {
    const n = new Map<string, number>();
    for (const d of destinations) n.set(d.cc, (n.get(d.cc) ?? 0) + 1);
    return [...n].sort((a, b) => countryNames[a[0]][locale].localeCompare(countryNames[b[0]][locale], locale));
  }, [locale]);
  const subLinks: [string, string][] = [["utvalda", dc.featured.title], ["hitta", dc.explorer.title], ["upplevelser", dc.experiences.title], ["teman", sub.themes], ["lander", sub.countries]];
  const [lead, ...more] = FEATURED.map((id) => destinationById[id]).filter(Boolean);

  return (
    <div>
      {/* Header: the full search lives here */}
      <header className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-8 md:pb-16 md:pt-16">
        <Kicker no={1}>{dc.hero.kicker}</Kicker>
        <h1 className="mt-5 max-w-4xl font-serif text-[clamp(2.4rem,6vw,4.75rem)] leading-[1.02] text-night">{dc.hero.title(destinations.length)}</h1>
        <p className="mt-5 max-w-2xl text-lg text-ink">{dc.intro}</p>
        <form
          role="search"
          onSubmit={(e) => { e.preventDefault(); ask({ q: heroQ, tag: null, cc: "" }); document.getElementById("hitta")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }}
          className="mt-8 flex max-w-2xl gap-2"
        >
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{dc.hero.search}</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input type="search" value={heroQ} onChange={(e) => setHeroQ(e.target.value)} placeholder={dc.hero.search} className="h-13 w-full rounded-full border border-line-strong bg-surface pl-11 pr-4 text-night placeholder:text-muted focus:border-forest" />
          </label>
          <button type="submit" className="h-13 shrink-0 rounded-full bg-forest px-6 font-medium text-ivory hover:bg-forest-dark">{dc.hero.searchButton}</button>
        </form>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm text-muted">{dc.hero.quick}</span>
          {EXPERIENCES.slice(0, 6).map((tg) => (
            <a key={tg} href="#hitta" onClick={() => ask({ tag: tg, q: "" })} className="rounded-full border border-line px-3.5 py-1.5 text-sm text-ink transition-colors hover:border-forest hover:text-night">{t.tags[tg]}</a>
          ))}
        </div>
      </header>

      {/* Section navigation – sticks under the site header */}
      <nav aria-label={sub.label} className="sticky top-16 z-20 border-y border-line bg-bg/95 backdrop-blur">
        <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 font-mono text-xs uppercase tracking-[0.12em] sm:px-8">
          {subLinks.map(([id, label], i) => (
            <li key={id} className="shrink-0">
              <a href={`#${id}`} className="flex items-center gap-2 rounded-full px-3 py-2 text-ink hover:bg-paper hover:text-night">
                <span className="text-signal">{String(i + 1).padStart(2, "0")}</span>{label}
              </a>
            </li>
          ))}
          <li className="ml-auto hidden shrink-0 sm:block"><span className="block px-3 py-2 text-muted">{sub.count(destinations.length)}</span></li>
        </ul>
      </nav>

      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        {/* Featured: one large, four smaller – not every place equally loud */}
        <section id="utvalda" className="scroll-mt-32 pt-16 md:pt-20" aria-labelledby="featured-h">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="featured-h" className="font-serif text-4xl text-night md:text-5xl">{dc.featured.title}</h2>
            <p className="max-w-md text-ink">{dc.featured.body}</p>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-12">
            {lead && (
              <Reveal className="col-span-2 lg:col-span-6 lg:row-span-2">
                <Link href={`/app/discover/${lead.id}`} className="group block">
                  <Photo id={lead.id} alt={dName(lead, locale)} credit="below" creditLabel={t.photo.by} className="[&>div]:aspect-[4/3] [&>div]:rounded-lg lg:[&>div]:aspect-[4/5]" imgClassName="transition-transform duration-[900ms] ease-out group-hover:scale-[1.03]" sizes="(max-width: 1024px) 100vw, 50vw" />
                  <p className="meta mt-4 text-sand">{lead.country[locale]}</p>
                  <h3 className="mt-1 font-serif text-4xl text-night transition-colors group-hover:text-signal md:text-5xl">{dName(lead, locale)}</h3>
                  <p className="mt-2 max-w-lg text-lg text-ink">{dLine(lead, locale)}</p>
                  <RailFact id={lead.id} />
                </Link>
              </Reveal>
            )}
            {more.map((d, i) => (
              <Reveal key={d.id} delay={0.06 * (i + 1)} className="col-span-1 lg:col-span-3">
                <Link href={`/app/discover/${d.id}`} className="group block">
                  <Photo id={d.id} alt={dName(d, locale)} className={cn("[&>div]:rounded-md", i % 2 ? "[&>div]:aspect-[4/5] lg:[&>div]:aspect-[4/3]" : "[&>div]:aspect-[4/5]")} imgClassName="transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]" sizes="(max-width: 1024px) 100vw, 25vw" />
                  <p className="meta mt-3 text-sand">{d.country[locale]}</p>
                  <h3 className="mt-1 font-serif text-xl text-night transition-colors group-hover:text-signal sm:text-2xl">{dName(d, locale)}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-ink">{dLine(d, locale)}</p>
                  <RailFact id={d.id} className="hidden sm:flex" />
                </Link>
              </Reveal>
            ))}
          </div>
        </section>

        {/* The explorer: search, filters, list or map */}
        <section id="hitta" className="mt-24 scroll-mt-32 border-t border-night pt-12 md:mt-32" aria-labelledby="explorer-h">
          <Kicker no={2}>{sub.all}</Kicker>
          <h2 id="explorer-h" className="mt-4 font-serif text-4xl text-night md:text-5xl">{dc.explorer.title}</h2>
          <p className="mt-3 max-w-2xl text-ink">{dc.explorer.body}</p>
          <div className="mt-8"><Explorer query={query} /></div>
        </section>

        {/* Experiences: editorial collections that open the explorer on the same filter */}
        <section id="upplevelser" className="mt-24 scroll-mt-32 md:mt-32" aria-labelledby="exp-h">
          <Kicker no={3}>{dc.experiences.title}</Kicker>
          <h2 id="exp-h" className="mt-4 font-serif text-4xl text-night md:text-5xl">{dc.experiences.title}</h2>
          <p className="mt-3 max-w-2xl text-ink">{dc.experiences.body}</p>
          {savedPlaces.length > 0 && <Collection title={dc.savedHeading} items={savedPlaces} />}
          {collections.map(([title, items, tag]) => <Collection key={title} title={title} items={items} onShowAll={tag ? () => ask({ tag, q: "", cc: "" }) : undefined} />)}
        </section>

        {/* Themes: the ready-made journeys, as a compact row */}
        <section id="teman" className="mt-24 scroll-mt-32 md:mt-32" aria-labelledby="themes-h">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Kicker no={4}>{sub.themes}</Kicker>
              <h2 id="themes-h" className="mt-4 font-serif text-4xl text-night md:text-5xl">{dc.themes}</h2>
              <p className="mt-3 max-w-xl text-ink">{dc.themesBody}</p>
            </div>
            <Link href="/app/journeys" className="group inline-flex items-center gap-2 font-medium text-night underline decoration-signal decoration-2 underline-offset-[6px]">{sub.journeys} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></Link>
          </div>
          <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {themes.slice(0, 4).map((th, i) => (
              <li key={th.id}><Reveal delay={0.06 * i}>
                <Link href={`/app/journeys/${th.id}`} className="group block">
                  <Photo id={th.cover} alt="" className={cn("[&>div]:rounded-md", i % 2 ? "[&>div]:aspect-[4/3]" : "[&>div]:aspect-[3/4]")} imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" sizes="(max-width: 640px) 100vw, 25vw" />
                  <p className="meta mt-3 text-sand">{dc.places(th.destinations.length)}</p>
                  <h3 className="mt-1 font-serif text-2xl leading-tight text-night transition-colors group-hover:text-signal">{th.title[locale]}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-ink">{th.destinations.map((id) => dName(destinationById[id], locale)).join(" · ")}</p>
                </Link>
              </Reveal></li>
            ))}
          </ul>
        </section>

        {/* Country index – opens the explorer on that country */}
        <section id="lander" className="mt-24 scroll-mt-32 pb-24 md:mt-32" aria-labelledby="land-h">
          <Kicker no={5}>{sub.countries}</Kicker>
          <h2 id="land-h" className="mt-4 font-serif text-4xl text-night md:text-5xl">{sub.countriesHeading}</h2>
          <p className="mt-3 text-ink">{sub.countriesBody}</p>
          <ul className="mt-8 grid grid-cols-1 gap-x-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {countries.map(([cc, n]) => (
              <li key={cc} className="border-b border-line">
                <a href="#hitta" onClick={() => ask({ cc, q: "", tag: null })} className="group flex items-baseline justify-between gap-3 py-3">
                  <span className="min-w-0 truncate font-serif text-xl text-night transition-colors group-hover:text-signal">{countryNames[cc][locale]}</span>
                  <span className="font-mono text-xs text-muted">{String(n).padStart(2, "0")}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
