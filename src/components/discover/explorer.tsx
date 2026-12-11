"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bookmark, BookmarkCheck, Check, LayoutGrid, Map as MapIcon, Plus, Search, SlidersHorizontal, TrainFront, X } from "lucide-react";
import { formatCurrency, useI18n } from "@/i18n/provider";
import { countryNames, destinationById, destinations, type Tag } from "@/features/destinations/data";
import { dLine, dName } from "@/features/destinations/util";
import { getLeg } from "@/features/route/rail-provider";
import { levelDaily, priceLevelOf, type PriceLevel } from "@/features/trips/estimate";
import { toggleSaved, useSaved } from "@/features/saved/store";
import { tripActions, useTrips } from "@/features/trips/store";
import { latestTrip } from "@/features/trips/select";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { StatusTag } from "@/components/ui/status-tag";
import { useHours } from "@/components/trips/route-insights";
import { cn } from "@/lib/utils";

const DiscoverMap = dynamic(() => import("@/components/discover/discover-map").then((m) => m.DiscoverMap), {
  ssr: false,
  loading: () => <div className="h-[70svh] min-h-[420px] rounded-md border border-line bg-[var(--map-land)]" aria-busy="true" />,
});

export const EXPERIENCES: Tag[] = ["mountains", "coast", "nature", "scenic", "city", "culture", "food", "nightlife"];
const HOURS = [3, 6, 10] as const;
const LEVELS: PriceLevel[] = [1, 2, 3, 4];
const PAGE = 12;

export type ExplorerQuery = { q?: string; tag?: Tag | null; cc?: string; nonce?: number };

/**
 * The Discover explorer: one place to search and filter every destination by experience, indicative travel time
 * from a starting point, price level and country – shown as a list or on the map. Travel times come from the
 * curated network (indicative); places without a known rail link are labelled, never given a made-up time.
 */
export function Explorer({ query }: { query: ExplorerQuery }) {
  const { t, locale } = useI18n();
  const x = t.discover.explorer;
  const hours = useHours();
  const trips = useTrips();
  const trip = trips?.length ? latestTrip(trips) : null;
  const saved = useSaved();
  const [q, setQ] = useState(query.q ?? "");
  const [tag, setTag] = useState<Tag | null>(query.tag ?? null);
  const [cc, setCc] = useState(query.cc ?? "");
  const [maxH, setMaxH] = useState<number | null>(null);
  const [level, setLevel] = useState<PriceLevel | null>(null);
  const [origin, setOrigin] = useState<string | null>(null);
  const [sort, setSort] = useState<"time" | "az" | "country">("time");
  const [view, setView] = useState<"list" | "map">("list");
  const [limit, setLimit] = useState(PAGE);
  const [panel, setPanel] = useState(false);
  const from = origin ?? trip?.originId ?? "stockholm";
  const cur = locale === "sv" ? "SEK" : "EUR";

  // Outside choices (hero search, experience links, the country index) replace the matching filter.
  useEffect(() => {
    if (query.nonce === undefined) return;
    if (query.q !== undefined) setQ(query.q);
    if (query.tag !== undefined) setTag(query.tag);
    if (query.cc !== undefined) setCc(query.cc);
    setLimit(PAGE);
  }, [query]);

  const origins = useMemo(() => [...destinations].sort((a, b) => a.name[locale].localeCompare(b.name[locale], locale)), [locale]);
  const ccs = useMemo(() => [...new Set(destinations.map((d) => d.cc))].sort((a, b) => countryNames[a][locale].localeCompare(countryNames[b][locale], locale)), [locale]);
  const legs = useMemo(() => new Map(destinations.map((d) => [d.id, d.id === from ? null : getLeg(from, d.id)])), [from]);

  const list = useMemo(() => {
    const s = q.trim().toLocaleLowerCase(locale);
    const out = destinations.filter((d) => {
      if (s && ![d.name.sv, d.name.en, d.country.sv, d.country.en, t.guide.regions[d.region]].some((v) => v.toLocaleLowerCase(locale).includes(s))) return false;
      if (tag && !d.tags.includes(tag)) return false;
      if (cc && d.cc !== cc) return false;
      if (level && priceLevelOf(d.cc) !== level) return false;
      if (maxH) {
        const l = legs.get(d.id);
        if (l && (l.status === "estimated" || l.minutes[0] > maxH * 60)) return false;
      }
      return true;
    });
    const name = (a: (typeof out)[number], b: (typeof out)[number]) => a.name[locale].localeCompare(b.name[locale], locale);
    const time = (id: string) => { const l = legs.get(id); return !l ? -1 : l.status === "estimated" ? 1e6 + l.minutes[0] : l.minutes[0]; };
    if (sort === "az") return out.sort(name);
    if (sort === "country") return out.sort((a, b) => a.country[locale].localeCompare(b.country[locale], locale) || name(a, b));
    return out.sort((a, b) => time(a.id) - time(b.id) || name(a, b));
  }, [q, tag, cc, level, maxH, sort, legs, locale, t]);

  useEffect(() => setLimit(PAGE), [q, tag, cc, level, maxH, sort, from]);
  const active = [q.trim(), tag, cc, maxH, level].filter(Boolean).length;
  const clear = () => { setQ(""); setTag(null); setCc(""); setMaxH(null); setLevel(null); };
  const chip = (on: boolean) => cn("rounded-full border px-3.5 py-1.5 text-sm transition-colors", on ? "border-forest bg-forest text-ivory" : "border-line bg-surface text-ink hover:border-forest/50");
  const fromName = dName(destinationById[from], locale);

  const filters = (
    <div className="grid gap-6">
      <fieldset>
        <legend className="meta text-muted">{x.experience}</legend>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setTag(null)} aria-pressed={!tag} className={chip(!tag)}>{x.any}</button>
          {EXPERIENCES.map((tg) => <button type="button" key={tg} onClick={() => setTag(tag === tg ? null : tg)} aria-pressed={tag === tg} className={chip(tag === tg)}>{t.tags[tg]}</button>)}
        </div>
      </fieldset>
      <div className="grid gap-6 lg:grid-cols-2">
        <fieldset>
          <legend className="meta flex flex-wrap items-center gap-x-2 text-muted">
            {x.time} {x.from}
            <select value={from} onChange={(e) => setOrigin(e.target.value)} className="max-w-[12rem] rounded-sm border border-line bg-surface px-2 py-1 font-sans text-sm normal-case tracking-normal text-night" aria-label={`${x.time} ${x.from}`}>
              {origins.map((d) => <option key={d.id} value={d.id}>{d.name[locale]}</option>)}
            </select>
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setMaxH(null)} aria-pressed={!maxH} className={chip(!maxH)}>{x.any}</button>
            {HOURS.map((h) => <button type="button" key={h} onClick={() => setMaxH(maxH === h ? null : h)} aria-pressed={maxH === h} className={chip(maxH === h)}>{x.upTo(h)}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend className="meta text-muted">{x.budget}</legend>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setLevel(null)} aria-pressed={!level} className={chip(!level)}>{x.any}</button>
            {LEVELS.map((l) => <button type="button" key={l} onClick={() => setLevel(level === l ? null : l)} aria-pressed={level === l} className={chip(level === l)}>{x.levels[l]}</button>)}
          </div>
          {level && <p className="mt-2 text-xs text-muted">{x.levelNote(formatCurrency(levelDaily(level, "budget", cur), cur, locale), formatCurrency(levelDaily(level, "comfort", cur), cur, locale))}</p>}
        </fieldset>
      </div>
    </div>
  );

  return (
    <div>
      {/* Search, country and the toggle between list and map */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-0 flex-1 basis-64">
          <span className="sr-only">{t.discover.hero.search}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.discover.hero.search} className="h-11 w-full rounded-full border border-line bg-surface pl-10 pr-4 text-night placeholder:text-muted focus:border-forest" />
        </label>
        <select value={cc} onChange={(e) => setCc(e.target.value)} aria-label={t.discover.country} className="h-11 rounded-full border border-line bg-surface px-4 text-sm text-night">
          <option value="">{t.discover.allCountries}</option>
          {ccs.map((c) => <option key={c} value={c}>{countryNames[c][locale]}</option>)}
        </select>
        <button type="button" onClick={() => setPanel((p) => !p)} aria-expanded={panel} aria-controls="explorer-filters" className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm text-night md:hidden">
          <SlidersHorizontal className="size-4" aria-hidden /> {x.filters}{active > 0 && <span className="grid size-5 place-items-center rounded-full bg-forest font-mono text-[10px] text-ivory">{active}</span>}
        </button>
        <div role="group" aria-label={x.view} className="ml-auto inline-flex rounded-full border border-line bg-surface p-1">
          {(["list", "map"] as const).map((v) => (
            <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors", view === v ? "bg-forest text-ivory" : "text-ink hover:text-night")}>
              {v === "list" ? <LayoutGrid className="size-4" aria-hidden /> : <MapIcon className="size-4" aria-hidden />} {x[v]}
            </button>
          ))}
        </div>
      </div>

      <div id="explorer-filters" className={cn("mt-6 rounded-lg border border-line bg-paper p-5 md:block", panel ? "block" : "hidden")}>{filters}</div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <p className="font-mono text-xs text-night" aria-live="polite">
          {x.results(list.length)}
          {active > 0 && <button type="button" onClick={clear} className="ml-3 inline-flex items-center gap-1 text-signal underline underline-offset-2 hover:text-night"><X className="size-3" aria-hidden />{x.clear}</button>}
        </p>
        {view === "list" && (
          <label className="flex items-center gap-2 text-sm text-muted">{t.discover.sort}
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="rounded-sm border border-line bg-surface px-2 py-1 text-night">
              <option value="time">{x.sorts.time}</option>
              <option value="az">{x.sorts.az}</option>
              <option value="country">{x.sorts.country}</option>
            </select>
          </label>
        )}
      </div>

      {view === "map" ? (
        <div className="mt-6">{!list.length && <p className="mb-4 text-ink">{x.none}</p>}<DiscoverMap ids={list.map((d) => d.id)} className="h-[70svh] min-h-[420px]" /></div>
      ) : list.length ? (
        <>
          <ul className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {list.slice(0, limit).map((d) => (
              <Card key={d.id} id={d.id} travel={legs.get(d.id) ?? null} fromName={fromName} hours={hours} saved={saved.includes(d.id)}
                trip={trip ? { id: trip.id, name: trip.name, has: trip.stops.some((s) => s.destinationId === d.id) } : null} />
            ))}
          </ul>
          {list.length > limit && (
            <div className="mt-10 text-center">
              <button type="button" onClick={() => setLimit((n) => n + PAGE)} className="inline-flex h-11 items-center rounded-full border border-night/25 px-6 text-sm font-medium text-night hover:border-night">{x.more(list.length - limit)}</button>
            </div>
          )}
        </>
      ) : (
        <p className="mt-10 text-ink">{x.none}</p>
      )}
      <p className="mt-6 flex items-center gap-2 text-xs text-muted"><StatusTag status="indicative" /> {x.timeNote}</p>
    </div>
  );
}

type TripRef = { id: string; name: string; has: boolean } | null;

/** One destination: photo, the place in a line, how far it is by train and quick actions. */
function Card({ id, travel, fromName, hours, saved, trip }: { id: string; travel: ReturnType<typeof getLeg> | null; fromName: string; hours: ReturnType<typeof useHours>; saved: boolean; trip: TripRef }) {
  const { t, locale } = useI18n();
  const x = t.discover.explorer;
  const reduce = useReducedMotion();
  const router = useRouter();
  const d = destinationById[id];
  const name = dName(d, locale);
  const add = () => {
    if (!trip) return;
    tripActions.addStop(trip.id, id);
    toast(t.discover.added(name, trip.name), { actionLabel: t.discover.viewTrip, action: () => router.push(`/app/trips/${trip.id}`) });
  };
  return (
    <li className="group relative">
      <Link href={`/app/discover/${id}`} className="block" tabIndex={-1} aria-hidden>
        <Photo id={id} alt="" className="[&>div]:aspect-[4/3] [&>div]:rounded-md" imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]" sizes="(max-width: 640px) 100vw, 33vw" />
      </Link>
      <button type="button" onClick={() => toggleSaved(id)} aria-pressed={saved} aria-label={saved ? x.unsave(name) : x.save(name)}
        className="absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-full bg-deep/55 text-white backdrop-blur transition-colors hover:bg-deep/75">
        {saved ? <BookmarkCheck className="size-4 text-cream" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
      </button>
      <p className="meta mt-3 text-sand">{d.country[locale]} · {t.budget.priceLevels[priceLevelOf(d.cc)]}</p>
      <h3 className="mt-1 font-serif text-2xl leading-tight text-night">
        <Link href={`/app/discover/${id}`} className="transition-colors hover:text-signal">{name}</Link>
      </h3>
      {dLine(d, locale) && <p className="mt-1 line-clamp-2 text-sm text-ink">{dLine(d, locale)}</p>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
        <p className={cn("flex items-center gap-1.5 font-mono text-xs", travel?.status === "estimated" ? "text-signal" : "text-night")}>
          <TrainFront className="size-3.5 shrink-0" aria-hidden />
          {!travel ? x.origin : travel.status === "estimated" ? x.noLink : x.travel(hours(travel.minutes[0], travel.minutes[1]), fromName)}
        </p>
        {trip && (
          <AnimatePresence mode="wait" initial={false}>
            {trip.has ? (
              <motion.span key="in" initial={reduce ? false : { scale: 0.6, rotate: -8, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 18 }}
                className="inline-flex items-center gap-1 rounded-full border border-forest px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-leaf">
                <Check className="size-3" aria-hidden /> {x.added}
              </motion.span>
            ) : (
              <motion.button key="add" type="button" onClick={add} exit={reduce ? undefined : { opacity: 0, scale: 0.9 }}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm text-night underline decoration-line underline-offset-4 hover:decoration-signal">
                <Plus className="size-3.5" aria-hidden /> {x.add}
              </motion.button>
            )}
          </AnimatePresence>
        )}
      </div>
    </li>
  );
}
