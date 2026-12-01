"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, ArrowUpRight, Clock3, MessageCircle, TrainFront, Vote } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById, destinations, type Tag } from "@/features/destinations/data";
import { photos } from "@/features/destinations/photos";
import { journeys } from "@/features/journeys/journeys";
import { useTrips } from "@/features/trips/store";
import { buildRoute, tripEndDate } from "@/features/trips/route";
import { tripStatus } from "@/features/trips/export";
import { tripHealth } from "@/features/trips/health";
import { unreadCount } from "@/features/trips/group";
import type { Trip } from "@/features/trips/schema";
import { useDemo } from "@/features/demo/store";
import { resolveItem } from "@/features/demo/items";
import { gems } from "@/features/demo/content/gems";
import { stories } from "@/features/demo/content/stories";
import { userById } from "@/features/demo/content/users";
import { gemsAlongTrip } from "@/features/explore/along-route";
import { Photo } from "@/components/ui/photo";
import { Avatar, AvatarStack } from "@/components/ui/avatar";
import { SaveButton, AddToTripButton } from "@/components/actions/item-actions";
import { cn } from "@/lib/utils";
import { HeroPlanner } from "./hero-planner";
import { homeCopy, seasons } from "./copy";

const today = () => new Date().toISOString().slice(0, 10);
const daysUntil = (iso: string) => Math.round((new Date(iso + "T00:00:00").getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000);

/** Deterministic "of the week" pick: changes every ISO week, stable within it. */
function weekly<T>(xs: T[], n: number) {
  const d = new Date();
  const week = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 1).getTime()) / 604_800_000) + d.getFullYear() * 53;
  let seed = week * 9301 + 49297;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  return [...xs].map((x) => ({ x, r: rnd() })).sort((a, b) => a.r - b.r).slice(0, n).map((o) => o.x);
}

function Section({ kicker, title, action, children, className }: { kicker: string; title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8", className)}>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="meta text-signal">{kicker}</p>
          <h2 className="mt-2 max-w-2xl font-serif text-3xl leading-tight text-night sm:text-4xl">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

const moreLink = "hidden shrink-0 items-center gap-1.5 pb-1 text-sm font-medium text-night hover:text-signal sm:inline-flex";

export function Home() {
  const c = useCopy(homeCopy);
  return (
    <div className="space-y-20 pb-8 sm:space-y-28">
      <Hero />
      <Dashboard />
      <Recommendations />
      <GemsOfWeek />
      <Season />
      <Routes />
      <NearNext />
      <Stories />
      <Popular />
      <p className="sr-only">{c.title}</p>
    </div>
  );
}

function Hero() {
  const c = useCopy(homeCopy);
  return (
    <section className="relative flex min-h-[92svh] items-end overflow-hidden text-white">
      <Photo id="hero-landwasser" alt={c.credit} priority sizes="100vw" className="absolute inset-0" imgClassName="animate-[kenburns_18s_ease-out_forwards]" />
      <div className="absolute inset-0 bg-gradient-to-t from-shade/85 via-shade/35 to-shade/30" aria-hidden />
      <div className="relative mx-auto w-full max-w-[1400px] px-4 pb-10 pt-32 sm:px-6 sm:pb-14 lg:px-8">
        <p className="meta text-white/75">{c.kicker}</p>
        <h1 className="mt-4 max-w-4xl font-serif text-[clamp(2.6rem,7vw,5.8rem)] leading-[0.98] tracking-[-0.01em]">{c.title}</h1>
        <p className="mt-5 max-w-xl text-lg text-white/85 sm:text-xl">{c.sub}</p>
        <div className="mt-8 max-w-5xl sm:mt-10">
          <HeroPlanner />
        </div>
        <p className="meta mt-5 text-right text-white/60">{c.credit} · {photos["hero-landwasser"]?.artist.split(" (")[0]}</p>
      </div>
    </section>
  );
}

// ── Personal dashboard ────────────────────────────────────────────────
function Dashboard() {
  const c = useCopy(homeCopy).dash;
  const { locale } = useI18n();
  const trips = useTrips();
  const name = useDemo((s) => s.profile.name);
  const saved = useDemo((s) => s.saved);
  const recent = useDemo((s) => s.recent);

  const { cont, upcoming, groups } = useMemo(() => {
    const ts = trips ?? [];
    const open = ts.filter((t) => tripStatus(t) !== "completed");
    const cont = [...open].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] ?? null;
    const upcoming = open.filter((t) => t.stops.length && tripEndDate(t) >= today()).sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(0, 3);
    const groups = open.filter((t) => t.group);
    return { cont, upcoming, groups };
  }, [trips]);

  const savedItems = useMemo(() => saved.slice(0, 8).map((s) => resolveItem(s.key, locale)).filter((x) => x !== null), [saved, locale]);
  const recentItems = useMemo(() => recent.slice(0, 6).map((k) => resolveItem(k, locale)).filter((x) => x !== null), [recent, locale]);

  if (trips === null) return <div className="h-64" aria-busy="true" />;

  return (
    <section className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl text-night sm:text-4xl">{c.hello(name.split(" ")[0])}</h2>
          <p className="mt-1 text-muted">{c.lead}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-12">
        {/* Continue planning */}
        {cont ? <ContinueCard trip={cont} /> : <div className="rounded-2xl border border-dashed border-line p-8 text-muted lg:col-span-7">{c.noTrips}</div>}

        {/* Upcoming + groups */}
        <div className="grid gap-5 lg:col-span-5">
          <div className="rounded-2xl border border-line bg-paper p-5">
            <p className="meta text-muted">{c.upcoming}</p>
            <ul className="mt-3 divide-y divide-line">
              {upcoming.length === 0 && <li className="py-3 text-sm text-muted">{c.noTrips}</li>}
              {upcoming.map((t) => {
                const n = daysUntil(t.startDate);
                return (
                  <li key={t.id}>
                    <Link href={`/trips/${t.id}`} className="group flex items-center gap-4 py-3">
                      <Photo id={t.cover || t.stops[0]?.destinationId} alt="" sizes="56px" className="size-14 shrink-0 overflow-hidden rounded-lg" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-night group-hover:text-signal">{t.name}</span>
                        <span className="block text-xs text-muted">{formatDate(t.startDate, locale, { day: "numeric", month: "short" })} – {formatDate(tripEndDate(t), locale, { day: "numeric", month: "short" })} · {c.stops(t.stops.length)}</span>
                      </span>
                      <span className={cn("shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px]", n <= 0 ? "bg-rail text-white" : "bg-surface text-night")}>{n <= 0 ? c.ongoing : c.inDays(n)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-2xl bg-pine p-5 text-white">
            <p className="meta text-white/60">{c.groups}</p>
            {groups.length === 0 ? (
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-sm text-white/75">{c.noGroups}</p>
                <Link href="/trips?tab=group" className="text-sm underline underline-offset-4">{c.newGroup}</Link>
              </div>
            ) : (
              <ul className="mt-3 space-y-3">
                {groups.map((t) => {
                  const unread = unreadCount(t);
                  const ideas = t.group!.suggestions.filter((s) => s.status === "open").length;
                  return (
                    <li key={t.id}>
                      <Link href={`/trips/${t.id}?tab=${unread ? "chat" : "ideas"}`} className="group flex items-center gap-4">
                        <AvatarStack ids={t.group!.members.map((m) => m.userId)} size={30} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium group-hover:underline">{t.name}</span>
                          <span className="flex flex-wrap gap-x-3 text-xs text-white/70">
                            {unread > 0 && <span className="inline-flex items-center gap-1"><MessageCircle className="size-3" aria-hidden /> {c.unread(unread)}</span>}
                            {ideas > 0 && <span className="inline-flex items-center gap-1"><Vote className="size-3" aria-hidden /> {c.openIdeas(ideas)}</span>}
                          </span>
                        </span>
                        <ArrowUpRight className="size-4 text-white/60" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Saved + recently viewed */}
      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="mb-3 flex items-baseline justify-between">
            <p className="meta text-muted">{c.saved}</p>
            <Link href="/explore/wishlist" className="text-sm text-night hover:text-signal">{c.seeAll} →</Link>
          </div>
          <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
            {savedItems.map((it) => (
              <li key={it.key} className="w-40 shrink-0 snap-start sm:w-44">
                <Link href={it.href} className="group block">
                  <Photo id={it.photo} alt={it.title} sizes="180px" className="aspect-[4/5] overflow-hidden rounded-xl" imgClassName="transition-transform duration-700 group-hover:scale-105" />
                  <p className="mt-2 truncate text-sm font-medium text-night">{it.title}</p>
                  <p className="truncate text-xs text-muted">{it.subtitle}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-4">
          <p className="meta mb-3 text-muted">{c.recent}</p>
          <ul className="space-y-2">
            {recentItems.map((it) => (
              <li key={it.key}>
                <Link href={it.href} className="group flex items-center gap-3">
                  <Photo id={it.photo} alt="" sizes="44px" className="size-11 shrink-0 overflow-hidden rounded-full" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-night group-hover:text-signal">{it.title}</span>
                    <span className="block truncate text-xs text-muted">{it.subtitle}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function ContinueCard({ trip }: { trip: Trip }) {
  const c = useCopy(homeCopy).dash;
  const { locale } = useI18n();
  const route = buildRoute(trip);
  const health = tripHealth(trip);
  const todo = health.items.reduce((a, i) => a + (i.count > 0 ? 1 : 0), 0);
  return (
    <Link href={`/trips/${trip.id}`} className="group relative block min-h-[340px] overflow-hidden rounded-2xl text-white lg:col-span-7">
      <Photo id={trip.cover || route[1]?.destination.id || trip.originId} alt="" sizes="(max-width: 1024px) 100vw, 800px" className="absolute inset-0" imgClassName="transition-transform duration-[1.4s] ease-out group-hover:scale-[1.03]" />
      <div className="absolute inset-0 bg-gradient-to-t from-shade/90 via-shade/30 to-transparent" aria-hidden />
      <div className="relative flex h-full min-h-[340px] flex-col justify-end p-6 sm:p-8">
        <p className="meta text-white/70">{c.continue}</p>
        <h3 className="mt-2 font-serif text-4xl leading-tight sm:text-5xl">{trip.name}</h3>
        <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/85">
          {route.map((p, i) => (
            <span key={`${p.destination.id}-${i}`} className="inline-flex items-center gap-2">
              {i > 0 && <TrainFront className="size-3 text-white/50" aria-hidden />}
              {p.destination.name[locale]}
            </span>
          ))}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm backdrop-blur">
            <Clock3 className="size-3.5" aria-hidden /> {todo ? c.todo(todo) : c.allSet}
          </span>
          {trip.group && <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-2 py-1 text-sm backdrop-blur"><AvatarStack ids={trip.group.members.map((m) => m.userId)} size={22} /> {c.members(trip.group.members.length)}</span>}
          <span className="ml-auto inline-flex items-center gap-2 rounded-full bg-rail px-4 py-2 text-sm font-medium">{c.continueOpen} <ArrowRight className="size-4" aria-hidden /></span>
        </div>
      </div>
    </Link>
  );
}

// ── Personal recommendations (rule-based) ────────────────────────────
function Recommendations() {
  const c = useCopy(homeCopy);
  const { locale } = useI18n();
  const interests = useDemo((s) => s.profile.interests);
  const trips = useTrips();
  const picks = useMemo(() => {
    const planned = new Set((trips ?? []).flatMap((t) => [t.originId, ...t.stops.map((s) => s.destinationId)]));
    const month = new Date().getMonth() + 1;
    const seasonal = new Set(seasons.find((s) => s.months.includes(month))?.ids ?? []);
    return destinations
      .filter((d) => photos[d.id] && !planned.has(d.id))
      .map((d) => {
        const match = d.tags.filter((t) => interests.includes(t));
        const score = match.length * 3 + (seasonal.has(d.id) ? 2 : 0) + (d.population && d.population < 80000 ? 1 : 0) + ((d.id.charCodeAt(0) + month) % 3) * 0.3;
        return { d, match, score };
      })
      .filter((x) => x.match.length)
      .sort((a, b) => b.score - a.score)
      .slice(0, 9);
  }, [interests, trips]);

  return (
    <Section kicker={c.recs.kicker} title={c.recs.title} action={<Link href="/explore" className={moreLink}>{c.season.cta} <ArrowRight className="size-4" aria-hidden /></Link>}>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {picks.map(({ d, match }, i) => (
          <article key={d.id} className={cn("group relative", i === 0 && "col-span-2 md:col-span-1 lg:col-span-2 lg:row-span-2", i === 5 && "hidden md:block", i >= 6 && "hidden lg:block")}>
            <Link href={`/destinations/${d.id}`} className="block">
              <Photo id={d.id} alt={d.name[locale]} sizes="(max-width: 768px) 50vw, 25vw" className={cn("overflow-hidden rounded-xl", i === 0 ? "aspect-[4/5] lg:aspect-auto lg:h-full lg:min-h-[420px]" : "aspect-[3/4]")} imgClassName="transition-transform duration-700 group-hover:scale-105" />
              <div className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-t from-shade/75 via-transparent to-transparent" aria-hidden />
              <div className="absolute inset-x-0 bottom-0 p-3 text-white sm:p-4">
                <p className={cn("font-serif leading-tight", i === 0 ? "text-3xl" : "text-xl")}>{d.name[locale]}</p>
                <p className="mt-0.5 text-xs text-white/80">{c.recs.because(c.interests[match[0] as Tag] ?? match[0])}</p>
              </div>
            </Link>
            <div className="absolute right-2 top-2 rounded-full bg-shade/30 backdrop-blur"><SaveButton item={{ kind: "destination", id: d.id }} tone="light" /></div>
          </article>
        ))}
      </div>
    </Section>
  );
}

// ── Hidden Gems of the week ──────────────────────────────────────────
function GemsOfWeek() {
  const c = useCopy(homeCopy);
  const { locale } = useI18n();
  const picks = useMemo(() => weekly(gems, 5), []);
  if (!picks.length) return null;
  const [lead, ...rest] = picks;
  const town = destinationById[lead.destinationId];
  return (
    <Section kicker={c.gems.kicker} title={c.gems.title} action={<Link href="/explore?topic=gems" className={moreLink}>{c.gems.cta} <ArrowRight className="size-4" aria-hidden /></Link>}>
      <div className="grid gap-6 lg:grid-cols-12">
        <article className="group relative lg:col-span-7">
          <Link href={`/gems/${lead.id}`} className="block overflow-hidden rounded-2xl">
            <Photo id={lead.photo} alt={lead.name[locale]} sizes="(max-width: 1024px) 100vw, 60vw" className="aspect-[4/3] lg:aspect-[16/11]" imgClassName="transition-transform duration-[1.2s] group-hover:scale-[1.03]" />
          </Link>
          <div className="mt-4 flex items-start justify-between gap-4">
            <div>
              <p className="meta text-muted">{town?.name[locale]} · {town?.country[locale]}</p>
              <Link href={`/gems/${lead.id}`}><h3 className="mt-1 font-serif text-3xl text-night hover:text-signal">{lead.name[locale]}</h3></Link>
              <p className="mt-2 max-w-xl text-ink">{lead.description[locale]}</p>
              <p className="mt-2 text-xs text-muted">{c.gems.fromStation(lead.distanceKm, lead.station)} · {c.estimate}</p>
            </div>
            <div className="flex shrink-0 flex-col items-center">
              <SaveButton item={{ kind: "gem", id: lead.id }} />
              <AddToTripButton item={{ kind: "gem", id: lead.id }} label={false} />
            </div>
          </div>
        </article>
        <ol className="grid content-start gap-6 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          {rest.map((g, i) => {
            const t = destinationById[g.destinationId];
            return (
              <li key={g.id} className="group flex gap-4">
                <span className="meta pt-1 text-muted">0{i + 2}</span>
                <Link href={`/gems/${g.id}`} className="shrink-0 overflow-hidden rounded-xl">
                  <Photo id={g.photo} alt={g.name[locale]} sizes="128px" className="h-24 w-28 sm:h-28 sm:w-32" imgClassName="transition-transform duration-700 group-hover:scale-105" />
                </Link>
                <div className="min-w-0">
                  <p className="meta text-muted">{t?.name[locale]}</p>
                  <Link href={`/gems/${g.id}`}><h3 className="font-serif text-xl leading-snug text-night hover:text-signal">{g.name[locale]}</h3></Link>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{g.description[locale]}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </Section>
  );
}

// ── Seasonal ─────────────────────────────────────────────────────────
function Season() {
  const c = useCopy(homeCopy);
  const { locale } = useI18n();
  const month = new Date().getMonth() + 1;
  const s = seasons.find((x) => x.months.includes(month)) ?? seasons[0];
  const ids = s.ids.filter((id) => destinationById[id] && photos[id]);
  return (
    <section className="bg-pine py-16 text-white sm:py-20">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-4">
          <p className="meta text-white/60">{c.season.kicker}</p>
          <h2 className="mt-3 font-serif text-4xl leading-tight">{s.title[locale]}</h2>
          <p className="mt-4 text-white/80">{s.body[locale]}</p>
          <Link href="/explore" className="mt-6 inline-flex items-center gap-2 rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-night hover:bg-surface">{c.season.cta} <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <ul className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 lg:col-span-8 lg:mx-0 lg:px-0">
          {ids.map((id) => {
            const d = destinationById[id];
            return (
              <li key={id} className="w-56 shrink-0 snap-start">
                <Link href={`/destinations/${id}`} className="group block">
                  <Photo id={id} alt={d.name[locale]} sizes="224px" className="aspect-[3/4] overflow-hidden rounded-xl" imgClassName="transition-transform duration-700 group-hover:scale-105" />
                  <p className="mt-3 font-serif text-xl">{d.name[locale]}</p>
                  <p className="text-xs text-white/60">{d.country[locale]}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// ── Railway routes ───────────────────────────────────────────────────
function Routes() {
  const c = useCopy(homeCopy);
  const { locale } = useI18n();
  const list = journeys.slice(0, 3);
  return (
    <Section kicker={c.routes.kicker} title={c.routes.title} action={<Link href="/explore?topic=rail" className={moreLink}>{c.routes.cta} <ArrowRight className="size-4" aria-hidden /></Link>}>
      <div className="grid gap-5 md:grid-cols-2">
        {list.map((j, i) => {
          const nights = j.stops.reduce((a, s) => a + s.nights, 0);
          return (
            <Link key={j.id} href={`/journeys/${j.id}`} className={cn("group relative overflow-hidden rounded-2xl text-white", i === 0 ? "md:row-span-2 min-h-[420px]" : "min-h-[220px]")}>
              <Photo id={j.cover} alt={j.title[locale]} sizes="(max-width: 768px) 100vw, 50vw" className="absolute inset-0" imgClassName="transition-transform duration-[1.2s] group-hover:scale-[1.03]" />
              <div className="absolute inset-0 bg-gradient-to-t from-shade/85 via-shade/25 to-transparent" aria-hidden />
              <div className="relative flex h-full flex-col justify-end p-6">
                <p className="meta text-white/70">{j.stops.length} · {c.routes.nights(nights)}</p>
                <h3 className={cn("mt-1 font-serif leading-tight", i === 0 ? "text-4xl" : "text-2xl")}>{j.title[locale]}</h3>
                {i === 0 && <p className="mt-2 max-w-md text-sm text-white/85">{j.intro[locale]}</p>}
                <p className="mt-3 flex flex-wrap gap-x-2 text-xs text-white/80">
                  {j.stops.map((s, k) => <span key={s.id}>{k > 0 && "— "}{destinationById[s.id]?.name[locale]}</span>)}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </Section>
  );
}

// ── Places near the next trip ────────────────────────────────────────
function NearNext() {
  const c = useCopy(homeCopy);
  const { locale } = useI18n();
  const trips = useTrips();
  const next = useMemo(() => (trips ?? []).filter((t) => tripStatus(t) === "upcoming" || tripStatus(t) === "ongoing").sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ?? null, [trips]);
  const near = useMemo(() => (next ? gemsAlongTrip(next, 80).filter((g) => !g.inTrip).slice(0, 4) : []), [next]);
  if (!next || !near.length) return null;
  return (
    <Section kicker={c.near.kicker} title={c.near.title(next.name)} action={<Link href={`/explore?topic=gems&along=${next.id}`} className={moreLink}>{c.near.cta} <ArrowRight className="size-4" aria-hidden /></Link>}>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {near.map(({ gem, km, nearDestinationId }) => (
          <li key={gem.id} className="group overflow-hidden rounded-2xl border border-line bg-paper">
            <Link href={`/gems/${gem.id}`} className="block">
              <Photo id={gem.photo} alt={gem.name[locale]} sizes="(max-width: 640px) 100vw, 25vw" className="aspect-[16/10]" imgClassName="transition-transform duration-700 group-hover:scale-105" />
            </Link>
            <div className="flex items-start justify-between gap-2 p-4">
              <div className="min-w-0">
                <Link href={`/gems/${gem.id}`} className="font-serif text-lg leading-snug text-night hover:text-signal">{gem.name[locale]}</Link>
                <p className="mt-1 text-xs text-muted">{c.near.km(km, destinationById[nearDestinationId]?.name[locale] ?? "")}</p>
              </div>
              <AddToTripButton item={{ kind: "gem", id: gem.id }} label={false} />
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

// ── Community stories ────────────────────────────────────────────────
function Stories() {
  const c = useCopy(homeCopy);
  const { locale } = useI18n();
  const list = stories.slice(0, 3);
  return (
    <Section kicker={c.stories.kicker} title={c.stories.title} action={<Link href="/explore?topic=stories" className={moreLink}>{c.stories.cta} <ArrowRight className="size-4" aria-hidden /></Link>}>
      <div className="grid gap-8 md:grid-cols-3">
        {list.map((s) => {
          const u = userById[s.authorId];
          return (
            <article key={s.id} className="group">
              <Link href={`/stories/${s.id}`} className="block overflow-hidden rounded-xl">
                <Photo id={s.cover} alt={s.title[locale]} sizes="(max-width: 768px) 100vw, 33vw" className="aspect-[4/3]" imgClassName="transition-transform duration-700 group-hover:scale-105" />
              </Link>
              <div className="mt-4 flex items-center gap-2 text-xs text-muted">
                <Avatar userId={s.authorId} size={24} /> {u?.name} · {c.stories.read(s.minutes)}
              </div>
              <Link href={`/stories/${s.id}`}><h3 className="mt-2 font-serif text-2xl leading-snug text-night hover:text-signal">{s.title[locale]}</h3></Link>
              <p className="mt-2 text-sm text-muted">{s.dek[locale]}</p>
            </article>
          );
        })}
      </div>
    </Section>
  );
}

// ── Popular destinations ─────────────────────────────────────────────
function Popular() {
  const c = useCopy(homeCopy);
  const { locale } = useI18n();
  const list = useMemo(() => destinations.filter((d) => photos[d.id] && (d.population ?? 0) > 400000).sort((a, b) => (b.population ?? 0) - (a.population ?? 0)).slice(0, 12), []);
  return (
    <Section kicker={c.popular.kicker} title={c.popular.title}>
      <ul className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        {list.map((d) => (
          <li key={d.id} className="relative w-64 shrink-0 snap-start">
            <Link href={`/destinations/${d.id}`} className="group block">
              <Photo id={d.id} alt={d.name[locale]} sizes="256px" className="aspect-[4/5] overflow-hidden rounded-xl" imgClassName="transition-transform duration-700 group-hover:scale-105" />
              <p className="mt-3 font-serif text-xl text-night group-hover:text-signal">{d.name[locale]}</p>
              <p className="text-xs text-muted">{d.country[locale]}</p>
            </Link>
            <div className="absolute right-2 top-2 rounded-full bg-shade/30 backdrop-blur"><SaveButton item={{ kind: "destination", id: d.id }} tone="light" /></div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
