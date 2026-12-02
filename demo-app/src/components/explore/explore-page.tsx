"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Bookmark, Dices, LayoutGrid, Map as MapIcon, Rows3, Search, SlidersHorizontal, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { countryNames, type Region } from "@/features/destinations/data";
import { useDemo } from "@/features/demo/store";
import type { ExploreTopic } from "@/features/demo/types";
import { applyFilters, buildCatalogue, diversify, matchesTopic, rankForYou, search, type ExploreFilters, type GemFilter, type Ranked } from "@/features/explore/feed";
import { useTrips } from "@/features/trips/store";
import { Dialog } from "@/components/ui/dialog";
import { Photo } from "@/components/ui/photo";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { FeedCard } from "./feed-card";
import { GridView } from "./grid-view";
import { FriendsRail } from "./friends-rail";
import { AlongRoute } from "./along-route";
import { SurpriseMe } from "./surprise-me";
import { exploreCopy } from "./copy";

const ExploreMap = dynamic(() => import("./explore-map").then((m) => m.ExploreMap), {
  ssr: false,
  loading: () => <div className="h-[calc(100svh-12.5rem)] min-h-[460px] animate-pulse border-y border-line bg-surface sm:rounded-md sm:border" aria-busy="true" />,
});

const TOPICS: ExploreTopic[] = ["foryou", "gems", "destinations", "food", "nature", "experiences", "rail", "stories"];
type View = "feed" | "grid" | "map";
const VIEW_KEY = "otr.explore.view";
const REGIONS: Region[] = ["scandinavia", "western", "central", "alps", "southern", "eastern", "balkans"];
const GEM_FILTERS: GemFilter[] = ["nature", "food", "beaches", "culture", "adventure", "rail"];

function setUrl(params: Record<string, string | null>) {
  try {
    const u = new URL(window.location.href);
    for (const [k, v] of Object.entries(params)) {
      if (v) u.searchParams.set(k, v);
      else u.searchParams.delete(k);
    }
    window.history.replaceState(window.history.state, "", u.pathname + (u.search ? u.search : ""));
  } catch {}
}

export function ExplorePage() {
  const c = useCopy(exploreCopy);
  const { t, locale } = useI18n();
  const sp = useSearchParams();
  const reduce = useReducedMotion();

  // ── URL / session state ──
  const initialTopic = (TOPICS.includes(sp.get("topic") as ExploreTopic) ? sp.get("topic") : sp.get("along") ? "gems" : "foryou") as ExploreTopic;
  const [topic, setTopicState] = useState<ExploreTopic>(initialTopic);
  const [view, setViewState] = useState<View>(sp.get("view") === "map" ? "map" : sp.get("view") === "grid" ? "grid" : "feed");
  const [focus, setFocus] = useState<string | null>(sp.get("focus"));
  const [alongTrip, setAlongTrip] = useState<string | null>(sp.get("along"));
  const [query, setQuery] = useState(sp.get("q") ?? "");
  const [filters, setFilters] = useState<ExploreFilters>({});
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [surprise, setSurprise] = useState(false);
  const [limit, setLimit] = useState(10);

  useEffect(() => {
    if (sp.get("view")) return;
    try {
      const v = sessionStorage.getItem(VIEW_KEY);
      if (v === "feed" || v === "grid" || v === "map") setViewState(v);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (sp.get("along")) setTimeout(() => document.getElementById("along")?.scrollIntoView({ behavior: "smooth", block: "start" }), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setView = (v: View) => {
    setViewState(v);
    setLimit(v === "grid" ? 24 : 10);
    try { sessionStorage.setItem(VIEW_KEY, v); } catch {}
    setUrl({ view: v === "feed" ? null : v, focus: v === "map" ? focus : null });
  };
  const setTopic = (tp: ExploreTopic) => {
    setTopicState(tp);
    setLimit(view === "grid" ? 24 : 10);
    if (tp !== "gems") setFilters((f) => ({ ...f, gem: undefined, budget: undefined }));
    setUrl({ topic: tp === "foryou" ? null : tp, along: null });
  };
  const viewOnMap = useCallback((key: string) => {
    setFocus(key);
    setViewState("map");
    try { sessionStorage.setItem(VIEW_KEY, "map"); } catch {}
    setUrl({ view: "map", focus: key });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  const onFocus = useCallback((key: string | null) => {
    setFocus(key);
    setUrl({ focus: key });
  }, []);

  // ── Data ──
  const myPosts = useDemo((s) => s.myPosts);
  const interests = useDemo((s) => s.profile.interests);
  const saved = useDemo((s) => s.saved);
  const trips = useTrips();
  const catalogue = useMemo(() => buildCatalogue(myPosts), [myPosts]);
  const month = new Date().getMonth() + 1;
  const ranked = useMemo(() => {
    const savedKeys = saved.map((x) => x.key);
    return rankForYou(catalogue, { interests, savedKeys, trips: trips ?? [], month, seed: new Date().toISOString().slice(0, 10) });
  }, [catalogue, interests, saved, trips, month]);

  const list: Ranked[] = useMemo(() => {
    const inTopic = ranked.filter((r) => matchesTopic(r.entry, topic));
    const kept = new Set(applyFilters(inTopic.map((r) => r.entry), filters));
    let out = inTopic.filter((r) => kept.has(r.entry));
    if (topic === "stories") out = [...out].sort((a, b) => (b.entry.createdAt ?? "").localeCompare(a.entry.createdAt ?? ""));
    return topic === "foryou" || topic === "gems" || topic === "food" || topic === "nature" || topic === "experiences" ? diversify(out) : out;
  }, [ranked, topic, filters]);

  const hits = useMemo(() => search(query, locale, myPosts), [query, locale, myPosts]);
  const searching = query.trim().length >= 2;
  const activeCount = Object.values(filters).filter(Boolean).length;
  const countries = useMemo(() => [...new Set(catalogue.map((e) => e.cc).filter(Boolean) as string[])].sort((a, b) => (countryNames[a]?.[locale] ?? a).localeCompare(countryNames[b]?.[locale] ?? b, locale)), [catalogue, locale]);

  // Infinite scroll
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = sentinel.current;
    if (!node || view === "map") return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setLimit((l) => l + (view === "grid" ? 16 : 8)), { rootMargin: "800px" });
    io.observe(node);
    return () => io.disconnect();
  }, [view, list.length, searching]);

  const shown = list.slice(0, limit);
  const fade = reduce ? {} : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.25 } };

  const controls = (
    <>
          <button onClick={() => setFiltersOpen(true)} className={cn("relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-sm px-2.5 text-sm", activeCount ? "text-signal" : "text-night hover:bg-surface")} aria-label={`${c.filters}${activeCount ? ` (${c.activeFilters(activeCount)})` : ""}`}>
            <SlidersHorizontal className="size-4" aria-hidden /><span className="hidden md:inline">{c.filters}</span>
            {activeCount > 0 && <span className="font-mono text-xs">{activeCount}</span>}
          </button>
          <div role="group" aria-label={c.viewLabel} className="flex shrink-0 rounded-md border border-line p-0.5">
            {([["feed", Rows3], ["grid", LayoutGrid], ["map", MapIcon]] as const).map(([v, Icon]) => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v} aria-label={c.view[v]} className={cn("inline-flex h-8 items-center gap-1.5 rounded-sm px-2 text-sm transition-colors sm:px-2.5", view === v ? "bg-night text-deep" : "text-muted hover:text-night")}>
                <Icon className="size-4" aria-hidden /><span className="hidden lg:inline">{c.view[v]}</span>
              </button>
            ))}
          </div>
    </>
  );

  return (
    <div className="pb-16">
      {/* Masthead */}
      <div className="mx-auto max-w-[1400px] px-4 pt-6 sm:px-6 md:pt-10 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-line pb-5">
          <div>
            <h1 className="font-serif text-3xl leading-tight text-night sm:text-5xl">{c.title}</h1>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
            <label className="relative min-w-0 flex-1 sm:w-80 sm:flex-none">
              <span className="sr-only">{c.searchLabel}</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setQuery("")}
                placeholder={c.searchPh}
                type="search"
                className="h-11 w-full rounded-md border border-line bg-paper pl-9 pr-9 text-sm text-night outline-none placeholder:text-muted focus:border-night/50"
              />
              {query && (
                <button onClick={() => setQuery("")} className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-sm text-muted hover:text-night" aria-label={c.clearSearch}><X className="size-4" aria-hidden /></button>
              )}
            </label>
            <button onClick={() => setSurprise(true)} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-md border border-line px-3 text-sm text-night hover:border-night/50 sm:px-4">
              <Dices className="size-4" aria-hidden /><span className="hidden sm:inline">{c.surprise}</span>
            </button>
            <div className="flex w-full items-center justify-between sm:hidden">{controls}</div>
            <Link href="/explore/wishlist" className="hidden h-11 sm:inline-flex shrink-0 items-center gap-2 rounded-md border border-line px-3 text-sm text-night hover:border-night/50 sm:px-4" aria-label={c.wishlist}>
              <Bookmark className="size-4" aria-hidden /><span className="hidden lg:inline">{c.wishlist}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Sticky topic tabs + view switch */}
      <div className="sticky top-16 z-30 border-b border-line bg-deep/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <nav aria-label={c.topicsLabel} className="no-scrollbar -mb-px flex min-w-0 flex-1 overflow-x-auto">
            {TOPICS.map((tp) => (
              <button
                key={tp}
                onClick={() => setTopic(tp)}
                aria-current={topic === tp ? "page" : undefined}
                className={cn("shrink-0 border-b-2 px-3 py-3.5 text-sm transition-colors", topic === tp ? "border-rail text-night" : "border-transparent text-muted hover:text-night")}
              >
                {c.topics[tp]}
              </button>
            ))}
          </nav>
          <div className="hidden items-center gap-3 sm:flex">{controls}</div>
        </div>
      </div>

      {/* Active filters */}
      {activeCount > 0 && !searching && (
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-4 gap-y-1 px-4 pt-4 text-sm sm:px-6 lg:px-8">
          <span className="meta text-muted">{c.activeFilters(activeCount)}:</span>
          {filters.cc && <span className="text-night">{countryNames[filters.cc]?.[locale]}</span>}
          {filters.region && <span className="text-night">{t.guide.regions[filters.region]}</span>}
          {filters.month && <span className="text-night">{c.months[filters.month - 1]}</span>}
          {filters.budget && <span className="text-night">{"€".repeat(filters.budget)}</span>}
          {filters.gem && <span className="text-night">{c.gemFilters[filters.gem]}</span>}
          <button onClick={() => setFilters({})} className="text-signal underline underline-offset-4 hover:text-night">{c.clearFilters}</button>
        </div>
      )}

      <div className="mx-auto max-w-[1400px] px-0 pt-5 sm:px-6 md:pt-8 lg:px-8">
        {searching ? (
          <SearchResults hits={hits} query={query} />
        ) : (
          <>
            {topic === "gems" && <div className="mb-8 px-4 sm:px-0"><AlongRoute tripId={alongTrip} onTripChange={(id) => { setAlongTrip(id); setUrl({ along: id }); }} /></div>}
            {(topic === "rail" || topic === "stories") && view !== "map" && (
              <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3 px-4 sm:px-0">
                <p className="max-w-2xl font-serif text-xl italic text-ink">{topic === "rail" ? c.railIntro : c.storiesIntro}</p>
                {topic === "rail" && <Link href="/journeys" className="inline-flex items-center gap-1.5 text-sm text-signal hover:text-night">{c.allJourneys}</Link>}
              </div>
            )}

            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={view} {...fade}>
                {list.length === 0 ? (
                  <div className="mx-4 border-y border-line py-16 text-center sm:mx-0">
                    <p className="font-serif text-2xl text-night">{c.empty}</p>
                    <p className="mt-2 text-sm text-muted">{c.emptyBody}</p>
                    {activeCount > 0 && <button onClick={() => setFilters({})} className="mt-5 inline-flex h-10 items-center rounded-md border border-line px-4 text-sm text-night hover:border-night/50">{c.clearFilters}</button>}
                  </div>
                ) : view === "map" ? (
                  <ExploreMap entries={list.map((r) => r.entry)} focusKey={focus} onFocus={onFocus} />
                ) : view === "grid" ? (
                  <div className="px-3 sm:px-0">
                    {topic === "foryou" && <div className="mb-10 px-1 sm:px-0"><FriendsRail /></div>}
                    <GridView items={shown} />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-10 [&>*]:min-w-0 lg:grid-cols-[minmax(0,620px)_1fr] lg:justify-center xl:grid-cols-[minmax(0,620px)_340px]">
                    <ol className="space-y-6 sm:space-y-10">
                      {shown.map((r, i) => (
                        <li key={r.entry.key}>
                          <FeedCard entry={r.entry} reason={r.reason} onViewMap={viewOnMap} priority={i === 0} />
                          {topic === "foryou" && i === 2 && <div className="mt-10 px-4 sm:px-0 lg:hidden"><FriendsRail /></div>}
                        </li>
                      ))}
                    </ol>
                    <aside className="hidden lg:block">
                      <div className="sticky top-36 space-y-6">
                        <FriendsRail variant="list" />
                        <div className="border-t border-line pt-5">
                          <p className="font-serif text-xl text-night">{c.surprise}</p>
                          <p className="mt-1 text-sm text-ink/85">{c.surpriseBody}</p>
                          <button onClick={() => setSurprise(true)} className="mt-3 inline-flex h-10 items-center gap-2 rounded-md bg-rail px-4 text-sm font-medium text-white hover:bg-rail-dark"><Dices className="size-4" aria-hidden /> {c.surpriseGo}</button>
                        </div>
                        {topic !== "gems" && (
                          <div className="border-t border-line pt-5">
                            <p className="font-serif text-xl text-night">{c.alongTitle}</p>
                            <button onClick={() => setTopic("gems")} className="mt-2 inline-flex items-center gap-1.5 text-sm text-night underline decoration-line underline-offset-4 hover:decoration-signal">{c.alongCta}</button>
                          </div>
                        )}
                      </div>
                    </aside>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
            {view !== "map" && list.length > 0 && (
              <div ref={sentinel} className="py-10 text-center">
                {shown.length < list.length ? (
                  <button onClick={() => setLimit((l) => l + 12)} className="inline-flex h-10 items-center rounded-md border border-line px-5 text-sm text-night hover:border-night/50">{c.loadMore}</button>
                ) : (
                  <p className="meta text-muted">{c.endOfFeed}</p>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Filters */}
      <Dialog open={filtersOpen} onClose={() => setFiltersOpen(false)} title={c.filtersTitle} closeLabel={c.close}>
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label={c.country} value={filters.cc ?? ""} onChange={(v) => setFilters((f) => ({ ...f, cc: v || undefined }))} options={[["", c.any], ...countries.map((cc) => [cc, countryNames[cc]?.[locale] ?? cc] as [string, string])]} />
            <Select label={c.region} value={filters.region ?? ""} onChange={(v) => setFilters((f) => ({ ...f, region: (v || undefined) as Region | undefined }))} options={[["", c.any], ...REGIONS.map((r) => [r, t.guide.regions[r]] as [string, string])]} />
            <Select label={c.month} value={String(filters.month ?? "")} onChange={(v) => setFilters((f) => ({ ...f, month: v ? Number(v) : undefined }))} options={[["", c.anyMonth], ...c.months.map((m, i) => [String(i + 1), m[0].toUpperCase() + m.slice(1)] as [string, string])]} />
            <Select label={c.budget} value={String(filters.budget ?? "")} onChange={(v) => setFilters((f) => ({ ...f, budget: v ? (Number(v) as 1 | 2 | 3) : undefined }))} options={[["", c.any], ...c.budgetLevels.map((b, i) => [String(i + 1), `${"€".repeat(i + 1)} · ${b}`] as [string, string])]} />
          </div>
          <fieldset>
            <legend className="meta text-muted">{c.gemType}</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {GEM_FILTERS.map((g) => (
                <button key={g} onClick={() => { setFilters((f) => ({ ...f, gem: f.gem === g ? undefined : g })); if (topic !== "gems") setTopicState("gems"); }} aria-pressed={filters.gem === g} className={cn("rounded-sm border px-3 py-1.5 text-sm", filters.gem === g ? "border-night bg-night text-deep" : "border-line text-ink hover:border-night/50")}>{c.gemFilters[g]}</button>
              ))}
            </div>
          </fieldset>
          <p className="text-xs text-muted">{c.budgetNote}</p>
          <div className="flex gap-2 border-t border-line pt-4">
            <button onClick={() => setFilters({})} className="h-11 flex-1 rounded-md border border-line text-sm text-night hover:border-night/50">{c.clearFilters}</button>
            <button onClick={() => setFiltersOpen(false)} className="h-11 flex-1 rounded-md bg-rail text-sm font-medium text-white hover:bg-rail-dark">{c.showResults(list.length)}</button>
          </div>
        </div>
      </Dialog>
      <SurpriseMe open={surprise} onClose={() => setSurprise(false)} />
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="block">
      <span className="meta text-muted">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="mt-1.5 block w-full rounded-md border border-line bg-surface px-3 py-2.5 text-sm text-night outline-none focus:border-night/50">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

function SearchResults({ hits, query }: { hits: ReturnType<typeof search>; query: string }) {
  const c = useCopy(exploreCopy);
  if (!hits.length) return <p className="mx-4 border-y border-line py-14 text-center text-ink sm:mx-0">{c.noHits(query.trim())}</p>;
  return (
    <section className="px-4 sm:px-0" aria-live="polite">
      <p className="meta text-muted">{c.results(hits.length)}</p>
      <ul className="mt-3 grid gap-x-8 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
        {hits.map((h) => (
          <li key={`${h.type}:${h.id}`} className="border-b border-line">
            <Link href={h.href} className="group flex items-center gap-4 py-3">
              {h.type === "user" ? <Avatar userId={h.id} size={48} /> : <Photo id={h.photo} alt="" className="size-12 shrink-0 overflow-hidden rounded-sm" sizes="48px" />}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-serif text-lg text-night group-hover:text-signal">{h.title}</span>
                <span className="block truncate text-xs text-muted">{h.sub}</span>
              </span>
              <span className="meta shrink-0 text-muted">{c.hitTypes[h.type]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
