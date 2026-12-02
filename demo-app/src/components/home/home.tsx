"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, MessageCircle, Search, Vote } from "lucide-react";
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

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false });
import { SaveButton, AddToTripButton } from "@/components/actions/item-actions";
import { cn } from "@/lib/utils";
import { HeroPlanner } from "./hero-planner";
import { HeroSlideshow } from "@/components/landing/hero-slideshow";
import { sampleRoute } from "@/features/trips/sample";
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

function Section({ kicker, title, action, children, className, tone = "deep" }: { kicker: string; title: string; action?: React.ReactNode; children: React.ReactNode; className?: string; tone?: "deep" | "paper" }) {
  return (
    <section className={cn("border-t border-line", tone === "paper" ? "bg-paper" : "bg-deep", className)}>
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-8 sm:py-24">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <p className="meta mb-4 text-signal">{kicker}</p>
            <h2 className="max-w-3xl font-serif text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04] text-night">{title}</h2>
          </div>
          {action}
        </div>
        {children}
      </div>
    </section>
  );
}

const moreLink = "hidden shrink-0 items-center gap-1.5 pb-2 text-signal hover:text-night sm:inline-flex";

export function Home() {
  const c = useCopy(homeCopy);
  return (
    <div>
      <Hero />
      <Band />
      <Dashboard />
      <GemsOfWeek />
      <Recommendations />
      <Season />
      <Routes />
      <NearNext />
      <Stories />
      <Popular />
      <Closing />
      <p className="sr-only">{c.title}</p>
    </div>
  );
}

function Hero() {
  const c = useCopy(homeCopy);
  const { t } = useI18n();
  const words = c.title.split(" ");
  return (
    <section className="relative h-[100svh] min-h-[620px] overflow-hidden bg-deep text-white">
      <HeroSlideshow slides={t.slides.items} labels={{ pause: t.slides.pause, play: t.slides.play, show: t.slides.show, credit: t.photo.by, prev: t.slides.prev, next: t.slides.next }} />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(11_31_45/0.88)_0%,rgb(11_31_45/0.45)_45%,rgb(11_31_45/0)_75%)]" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-deep to-transparent" aria-hidden />
      <div className="pointer-events-none relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-28 pt-24 sm:px-8 md:justify-center md:pb-0 [&_a]:pointer-events-auto">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>
          <p className="meta mb-6 text-sand">{c.kicker}</p>
          <h1 className="max-w-4xl font-serif text-[clamp(2.6rem,7vw,6rem)] font-medium leading-[0.98] tracking-[-0.015em]">
            {words.slice(0, -1).join(" ")} <span className="text-signal">{words[words.length - 1]}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/85">{c.sub}</p>
          <div className="mt-9 flex flex-wrap items-center gap-5">
            <a href="#plan" className="group inline-flex items-center gap-2 rounded-full bg-rail px-7 py-3.5 font-medium text-white transition-colors hover:bg-rail-dark">
              {c.form.start} <ArrowDown className="size-4 transition-transform group-hover:translate-y-0.5" aria-hidden />
            </a>
            <Link href="/explore" className="inline-flex items-center gap-2 text-white/85 underline-offset-4 hover:underline">
              {c.band.explore} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/** Discover · Map · Plan – the original three-panel band, now with the full trip-starting form. */
function Band() {
  const { t, locale } = useI18n();
  const h = t.home2;
  const c = useCopy(homeCopy);
  const router = useRouter();
  const [q, setQ] = useState("");
  const route = useMemo(() => {
    const pts = [sampleRoute.originId, ...sampleRoute.stops.map((x) => x.destinationId)].map((id) => destinationById[id]).filter(Boolean);
    return pts.map((p) => ({ lat: p.lat, lon: p.lon, label: p.name[locale] }));
  }, [locale]);
  return (
    <section id="plan" className="scroll-mt-16 border-b border-line bg-deep">
      <div className="mx-auto grid max-w-7xl gap-px overflow-hidden bg-line lg:grid-cols-12">
        <div className="bg-deep p-6 sm:p-8 lg:col-span-4">
          <h2 className="font-serif text-3xl text-night">{h.discoverTitle}</h2>
          <p className="mt-1 text-sm text-muted">{h.discoverSub}</p>
          <form
            className="relative mt-5"
            onSubmit={(e) => {
              e.preventDefault();
              const n = q.trim().toLocaleLowerCase(locale);
              const hit = n ? destinations.find((d) => d.name[locale].toLocaleLowerCase(locale).startsWith(n)) : null;
              router.push(hit ? `/destinations/${hit.id}` : `/explore${n ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
            }}
          >
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={h.discoverSearch} aria-label={h.discoverSearch} className="w-full rounded-full border border-line bg-paper py-3 pl-11 pr-4 text-night outline-none placeholder:text-muted focus:border-night" />
          </form>
          <ul className="mt-5 grid grid-cols-3 gap-3">
            {["paris", "cinqueterre", "vienna"].map((id) => destinationById[id]).filter(Boolean).map((d) => (
              <li key={d.id}>
                <Link href={`/destinations/${d.id}`} className="group relative block overflow-hidden rounded-md">
                  <Photo id={d.id} alt={d.name[locale]} className="[&>div]:aspect-[3/4]" imgClassName="transition-transform duration-700 group-hover:scale-105" sizes="180px" />
                  <span className="absolute inset-0 bg-gradient-to-t from-shade/90 via-transparent" aria-hidden />
                  <span className="absolute bottom-2 left-2.5 right-2"><span className="block font-serif text-base leading-tight text-white">{d.name[locale]}</span><span className="text-[11px] text-white/70">{d.country[locale]}</span></span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/explore" className="mt-5 inline-flex items-center gap-1.5 text-sm text-signal hover:text-night">{h.discoverAll} <ArrowRight className="size-3.5" aria-hidden /></Link>
        </div>
        <div className="relative min-h-[360px] bg-deep lg:col-span-4">
          <TripMap locale={locale} points={route} interactive={false} ariaLabel={h.mapTitle} className="absolute inset-0" />
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
            <p className="max-w-[14rem] rounded-md bg-shade/85 p-3 text-xs text-ink backdrop-blur"><span className="block font-serif text-lg text-night">{h.mapTitle}</span>{h.mapSub}</p>
            <Link href="/explore?view=map" className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-night px-4 py-2 text-sm font-medium text-deep hover:bg-sand">{h.mapCta}</Link>
          </div>
        </div>
        <div className="bg-ivory p-6 text-[#0b1f2d] sm:p-8 lg:col-span-4">
          <h2 className="font-serif text-3xl">{h.planTitle}</h2>
          <p className="mb-5 mt-1 text-sm text-[#4a5560]">{c.band.planSub}</p>
          <HeroPlanner />
        </div>
      </div>
    </section>
  );
}

// ── Personal dashboard: your trips as a departure board ─────────────
function Dashboard() {
  const c = useCopy(homeCopy).dash;
  const { locale } = useI18n();
  const trips = useTrips();
  const name = useDemo((s) => s.profile.name);
  const saved = useDemo((s) => s.saved);
  const recent = useDemo((s) => s.recent);

  const { cont, board, groups } = useMemo(() => {
    const ts = trips ?? [];
    const open = ts.filter((t) => tripStatus(t) !== "completed");
    const cont = [...open].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] ?? null;
    const board = open.filter((t) => t.stops.length).sort((a, b) => a.startDate.localeCompare(b.startDate));
    const groups = open.filter((t) => t.group);
    return { cont, board, groups };
  }, [trips]);

  const savedItems = useMemo(() => saved.slice(0, 10).map((s) => resolveItem(s.key, locale)).filter((x) => x !== null), [saved, locale]);
  const recentItems = useMemo(() => recent.slice(0, 5).map((k) => resolveItem(k, locale)).filter((x) => x !== null), [recent, locale]);

  if (trips === null) return <div className="h-96 bg-deep" aria-busy="true" />;

  return (
    <>
      {/* Departure board */}
      <section className="bg-deep text-white" aria-label={c.upcoming}>
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <p className="meta text-sand">{c.hello(name.split(" ")[0])} · {c.upcoming}</p>
            <Link href="/trips" className="meta text-white/60 hover:text-white">{c.seeAll}</Link>
          </div>
          <div className="meta mt-4 grid grid-cols-[4.5rem_1fr_6rem] gap-4 border-t border-white/15 pb-3 pt-4 text-white/55 sm:grid-cols-[7rem_1fr_10rem_8rem]">
            <span>{c.boardDate}</span><span>{c.boardTrip}</span><span className="hidden sm:block">{c.boardStatus}</span><span className="text-right">{c.boardDeparts}</span>
          </div>
          <ul>
            {board.length === 0 && <li className="border-t border-white/10 py-4 font-mono text-sm text-white/60">{c.noTrips}</li>}
            {board.map((t, i) => {
              const n = daysUntil(t.startDate);
              const todo = tripHealth(t).items.filter((x) => x.count > 0).length;
              const unread = unreadCount(t);
              return (
                <motion.li key={t.id} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.06 }}>
                  <Link href={`/trips/${t.id}`} className="group grid grid-cols-[4.5rem_1fr_6rem] items-baseline gap-4 border-t border-white/10 py-3.5 font-mono text-sm sm:grid-cols-[7rem_1fr_10rem_8rem] sm:text-base">
                    <span className="text-sand">{formatDate(t.startDate, locale, { day: "2-digit", month: "short" })}</span>
                    <span className="min-w-0 truncate uppercase tracking-wider group-hover:text-signal">
                      {t.name}
                      <span className="text-white/50"> · {t.stops.map((s) => destinationById[s.destinationId]?.name[locale]).filter(Boolean).slice(0, 4).join(" – ")}</span>
                    </span>
                    <span className="hidden text-xs text-white/70 sm:block">
                      {t.group ? (unread ? c.unread(unread) : c.members(t.group.members.length)) : todo ? c.todo(todo) : c.allSet}
                    </span>
                    <span className="text-right text-white/85">{n <= 0 ? c.ongoing : c.inDays(n)}</span>
                  </Link>
                </motion.li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Continue · groups · saved */}
      <section className="border-t border-line bg-paper">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 py-20 sm:px-8 lg:grid-cols-12 [&>*]:min-w-0">
          <div className="lg:col-span-7">
            <p className="meta mb-4 text-signal">{c.continue}</p>
            {cont ? <ContinueCard trip={cont} /> : <p className="text-muted">{c.noTrips}</p>}
          </div>
          <div className="lg:col-span-5">
            <p className="meta mb-4 text-signal">{c.groups}</p>
            {groups.length === 0 ? (
              <p className="text-sm text-muted">{c.noGroups} <Link href="/trips?tab=group" className="text-signal underline-offset-4 hover:underline">{c.newGroup}</Link></p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {groups.map((t) => {
                  const unread = unreadCount(t);
                  const ideas = t.group!.suggestions.filter((s) => s.status === "open").length;
                  return (
                    <li key={t.id}>
                      <Link href={`/trips/${t.id}?tab=${unread ? "chat" : "ideas"}`} className="group flex items-center gap-4 py-4">
                        <AvatarStack ids={t.group!.members.map((m) => m.userId)} size={30} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-serif text-xl text-night group-hover:text-signal">{t.name}</span>
                          <span className="mt-0.5 flex flex-wrap gap-x-4 text-xs text-muted">
                            {unread > 0 && <span className="inline-flex items-center gap-1 text-signal"><MessageCircle className="size-3" aria-hidden /> {c.unread(unread)}</span>}
                            {ideas > 0 && <span className="inline-flex items-center gap-1"><Vote className="size-3" aria-hidden /> {c.openIdeas(ideas)}</span>}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-10 flex items-baseline justify-between">
              <p className="meta text-signal">{c.recent}</p>
            </div>
            <ul className="mt-4 space-y-3">
              {recentItems.map((it) => (
                <li key={it.key}>
                  <Link href={it.href} className="group flex items-center gap-3">
                    <Photo id={it.photo} alt="" sizes="48px" className="size-12 shrink-0 overflow-hidden rounded-sm" />
                    <span className="min-w-0">
                      <span className="block truncate text-night group-hover:text-signal">{it.title}</span>
                      <span className="block truncate text-xs text-muted">{it.subtitle}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-12">
            <div className="mb-4 flex items-baseline justify-between">
              <p className="meta text-signal">{c.saved}</p>
              <Link href="/explore/wishlist" className="text-sm text-signal hover:text-night">{c.seeAll}</Link>
            </div>
            <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
              {savedItems.map((it, i) => (
                <li key={it.key} className="w-40 shrink-0 snap-start sm:w-44">
                  <Link href={it.href} className="group block">
                    <Photo id={it.photo} alt={it.title} sizes="176px" className={cn("[&>div]:rounded-md", i % 2 ? "[&>div]:aspect-[9/16]" : "[&>div]:aspect-[9/15]")} imgClassName="transition-transform duration-700 group-hover:scale-105" />
                    <p className="mt-2 font-serif text-base leading-snug text-night group-hover:text-signal">{it.title}</p>
                    <p className="truncate text-xs text-muted">{it.subtitle}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}

function ContinueCard({ trip }: { trip: Trip }) {
  const c = useCopy(homeCopy).dash;
  const { locale } = useI18n();
  const route = buildRoute(trip);
  const health = tripHealth(trip);
  const todo = health.items.filter((i) => i.count > 0).length;
  return (
    <Link href={`/trips/${trip.id}`} className="group block">
      <div className="relative overflow-hidden rounded-md">
        <Photo id={trip.cover || route[1]?.destination.id || trip.originId} alt="" sizes="(max-width: 1024px) 100vw, 700px" className="[&>div]:aspect-[16/9]" imgClassName="transition-transform duration-[1.4s] ease-out group-hover:scale-[1.03]" />
      </div>
      <h3 className="mt-5 font-serif text-4xl leading-tight text-night group-hover:text-signal">{trip.name}</h3>
      <p className="meta mt-3 text-muted">
        {formatDate(trip.startDate, locale, { day: "numeric", month: "short" })} – {formatDate(tripEndDate(trip), locale, { day: "numeric", month: "short", year: "numeric" })} · {c.stops(trip.stops.length)}
      </p>
      <p className="mt-3 text-ink/85">{route.map((p) => p.destination.name[locale]).join(" — ")}</p>
      <p className="mt-4 flex items-center gap-4 text-sm">
        <span className={todo ? "text-sand" : "text-forest-light"}>{todo ? c.todo(todo) : c.allSet}</span>
        <span className="inline-flex items-center gap-1.5 text-signal">{c.continueOpen} <ArrowRight className="size-4" aria-hidden /></span>
      </p>
    </Link>
  );
}

// ── Personal recommendations (rule-based) ────────────────────────────
function Recommendations() {
  const c = useCopy(homeCopy);
  const { locale, t } = useI18n();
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
      .slice(0, 5);
  }, [interests, trips]);
  if (!picks.length) return null;
  const [lead, ...rest] = picks;

  return (
    <Section tone="paper" kicker={c.recs.kicker} title={c.recs.title} action={<Link href="/explore" className={moreLink}>{c.season.cta} <ArrowRight className="size-4" aria-hidden /></Link>}>
      <div className="grid gap-10 lg:grid-cols-12">
        <article className="group relative lg:col-span-6">
          <Link href={`/destinations/${lead.d.id}`} className="block">
            <Photo id={lead.d.id} alt={lead.d.name[locale]} sizes="(max-width: 1024px) 100vw, 50vw" credit="below" creditLabel={t.photo.by} className="[&>div]:aspect-[4/5] [&>div]:rounded-md" imgClassName="transition-transform duration-[1.2s] group-hover:scale-[1.03]" />
          </Link>
          <p className="meta mt-4 text-muted">{lead.d.country[locale]} · {c.recs.because(c.interests[lead.match[0] as Tag] ?? lead.match[0])}</p>
          <div className="flex items-start justify-between gap-4">
            <Link href={`/destinations/${lead.d.id}`}><h3 className="mt-2 font-serif text-4xl text-night hover:text-signal">{lead.d.name[locale]}</h3></Link>
            <SaveButton item={{ kind: "destination", id: lead.d.id }} />
          </div>
          {lead.d.line && <p className="mt-2 max-w-md text-ink/85">{lead.d.line[locale]}</p>}
        </article>
        <ol className="grid content-start gap-x-6 gap-y-10 sm:grid-cols-2 lg:col-span-6">
          {rest.map(({ d, match }, i) => (
            <li key={d.id} className="group">
              <Link href={`/destinations/${d.id}`} className="block overflow-hidden rounded-md">
                <Photo id={d.id} alt={d.name[locale]} sizes="(max-width: 640px) 100vw, 25vw" className="[&>div]:aspect-[4/3]" imgClassName="transition-transform duration-700 group-hover:scale-105" />
              </Link>
              <p className="meta mt-3 text-muted">0{i + 2} · {c.interests[match[0] as Tag] ?? match[0]}</p>
              <Link href={`/destinations/${d.id}`}><h3 className="mt-1 font-serif text-2xl text-night hover:text-signal">{d.name[locale]}</h3></Link>
              <p className="text-sm text-muted">{d.country[locale]}</p>
            </li>
          ))}
        </ol>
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
      <div className="grid gap-12 lg:grid-cols-12">
        <article className="group lg:col-span-7">
          <Link href={`/gems/${lead.id}`} className="block overflow-hidden rounded-md">
            <Photo id={lead.photo} alt={lead.name[locale]} sizes="(max-width: 1024px) 100vw, 60vw" className="[&>div]:aspect-[3/2]" imgClassName="transition-transform duration-[1.2s] group-hover:scale-[1.03]" />
          </Link>
          {lead.photoShows && <p className="meta mt-2 text-muted">{lead.photoShows[locale]}</p>}
          <div className="mt-5 flex items-start justify-between gap-6">
            <div>
              <p className="meta text-signal">01 · {town?.name[locale]} · {town?.country[locale]}</p>
              <Link href={`/gems/${lead.id}`}><h3 className="mt-2 font-serif text-4xl text-night hover:text-signal">{lead.name[locale]}</h3></Link>
              <p className="mt-3 max-w-xl text-lg text-ink/85">{lead.description[locale]}</p>
              <p className="mt-3 font-mono text-xs text-muted">{c.gems.fromStation(lead.distanceKm, lead.station)} · {c.estimate}</p>
            </div>
            <div className="flex shrink-0 flex-col">
              <SaveButton item={{ kind: "gem", id: lead.id }} />
              <AddToTripButton item={{ kind: "gem", id: lead.id }} label={false} />
            </div>
          </div>
        </article>
        <ol className="divide-y divide-line border-y border-line lg:col-span-5">
          {rest.map((g, i) => {
            const t = destinationById[g.destinationId];
            return (
              <li key={g.id} className="group flex gap-5 py-5">
                <Link href={`/gems/${g.id}`} className="shrink-0 overflow-hidden rounded-sm">
                  <Photo id={g.photo} alt={g.name[locale]} sizes="120px" className="h-24 w-28" imgClassName="transition-transform duration-700 group-hover:scale-105" />
                </Link>
                <div className="min-w-0">
                  <p className="meta text-muted">0{i + 2} · {t?.name[locale]}</p>
                  <Link href={`/gems/${g.id}`}><h3 className="mt-1 font-serif text-xl leading-snug text-night hover:text-signal">{g.name[locale]}</h3></Link>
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
    <section className="relative overflow-hidden border-t border-line text-white">
      <Photo id={s.cover} alt="" sizes="100vw" className="absolute inset-0" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(11_31_45/0.94)_0%,rgb(11_31_45/0.75)_45%,rgb(11_31_45/0.35)_100%)]" aria-hidden />
      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-24 sm:px-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="meta text-sand">{c.season.kicker}</p>
          <h2 className="mt-4 font-serif text-[clamp(2rem,4vw,3.25rem)] leading-[1.04]">{s.title[locale]}</h2>
          <p className="mt-5 text-white/80">{s.body[locale]}</p>
          <Link href="/explore" className="mt-7 inline-flex items-center gap-2 text-signal hover:text-white">{c.season.cta} <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 lg:col-span-8 lg:mx-0 lg:px-0">
          {ids.map((id, i) => {
            const d = destinationById[id];
            return (
              <li key={id} className="w-44 shrink-0 snap-start">
                <Link href={`/destinations/${id}`} className="group block">
                  <Photo id={id} alt={d.name[locale]} sizes="176px" className={cn("[&>div]:rounded-md", i % 2 ? "[&>div]:aspect-[9/16]" : "[&>div]:aspect-[9/15]")} imgClassName="transition-transform duration-700 group-hover:scale-105" />
                  <p className="mt-2 font-serif text-lg leading-snug">{d.name[locale]}</p>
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

// ── Railway routes: filmstrip, like the original site ────────────────
function Routes() {
  const c = useCopy(homeCopy);
  const { locale } = useI18n();
  return (
    <section className="border-t border-line bg-deep">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-24 sm:px-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="meta mb-4 text-signal">{c.routes.kicker}</p>
          <h2 className="font-serif text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.04] text-night">{c.routes.title}</h2>
          <Link href="/explore?topic=rail" className="mt-6 inline-flex items-center gap-1.5 text-signal hover:text-night">{c.routes.cta} <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:col-span-8">
          {journeys.slice(0, 10).map((j, i) => (
            <li key={j.id} className="w-40 shrink-0 snap-start sm:w-44">
              <Link href={`/journeys/${j.id}`} className="group block">
                <Photo id={j.cover} alt="" className={cn("[&>div]:rounded-md", i % 2 ? "[&>div]:aspect-[9/16]" : "[&>div]:aspect-[9/15]")} imgClassName="transition-transform duration-700 group-hover:scale-105" sizes="176px" />
                <p className="mt-2 font-serif text-base leading-snug text-night group-hover:text-signal">{j.title[locale]}</p>
                <p className="font-mono text-[11px] text-muted">{j.stops.length} · {c.routes.nights(j.stops.reduce((a, s) => a + s.nights, 0))}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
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
    <Section tone="paper" kicker={c.near.kicker} title={c.near.title(next.name)} action={<Link href={`/explore?topic=gems&along=${next.id}`} className={moreLink}>{c.near.cta} <ArrowRight className="size-4" aria-hidden /></Link>}>
      <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {near.map(({ gem, km, nearDestinationId }) => (
          <li key={gem.id} className="group">
            <Link href={`/gems/${gem.id}`} className="block overflow-hidden rounded-md">
              <Photo id={gem.photo} alt={gem.name[locale]} sizes="(max-width: 640px) 100vw, 25vw" className="[&>div]:aspect-[4/5]" imgClassName="transition-transform duration-700 group-hover:scale-105" />
            </Link>
            <p className="meta mt-3 text-muted">{c.near.km(km, destinationById[nearDestinationId]?.name[locale] ?? "")}</p>
            <div className="flex items-start justify-between gap-2">
              <Link href={`/gems/${gem.id}`} className="mt-1 font-serif text-xl leading-snug text-night hover:text-signal">{gem.name[locale]}</Link>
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
      <div className="grid gap-10 md:grid-cols-3">
        {list.map((s) => {
          const u = userById[s.authorId];
          return (
            <article key={s.id} className="group">
              <Link href={`/stories/${s.id}`} className="block overflow-hidden rounded-md">
                <Photo id={s.cover} alt={s.title[locale]} sizes="(max-width: 768px) 100vw, 33vw" className="[&>div]:aspect-[3/2]" imgClassName="transition-transform duration-700 group-hover:scale-105" />
              </Link>
              <p className="meta mt-4 flex items-center gap-2 text-muted"><Avatar userId={s.authorId} size={22} /> {u?.name} · {c.stories.read(s.minutes)}</p>
              <Link href={`/stories/${s.id}`}><h3 className="mt-2 font-serif text-2xl leading-snug text-night hover:text-signal">{s.title[locale]}</h3></Link>
              <p className="mt-2 text-sm text-ink/75">{s.dek[locale]}</p>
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
    <Section tone="paper" kicker={c.popular.kicker} title={c.popular.title}>
      <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {list.map((d) => (
          <li key={d.id} className="relative w-56 shrink-0 snap-start">
            <Link href={`/destinations/${d.id}`} className="group block">
              <Photo id={d.id} alt={d.name[locale]} sizes="224px" className="[&>div]:aspect-[3/4] [&>div]:rounded-md" imgClassName="transition-transform duration-700 group-hover:scale-105" />
              <p className="mt-3 font-serif text-xl text-night group-hover:text-signal">{d.name[locale]}</p>
              <p className="text-xs text-muted">{d.country[locale]}</p>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

// ── Closing image ────────────────────────────────────────────────────
function Closing() {
  const c = useCopy(homeCopy);
  const { t } = useI18n();
  return (
    <section className="relative h-[80svh] min-h-[480px] overflow-hidden text-white">
      <Photo id="hero-lagobianco" alt="Lago Bianco, Bernina" sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} caption="Lago Bianco, Bernina" />
      <div className="absolute inset-0 bg-gradient-to-t from-deep via-shade/30 to-transparent" aria-hidden />
      <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-16 sm:px-8">
        <h2 className="max-w-3xl font-serif text-[clamp(2.5rem,6vw,5rem)] leading-[0.98]">{c.closing}</h2>
        <Link href="/plan" className="mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-rail px-7 py-3.5 font-medium text-white hover:bg-rail-dark">
          {c.form.start} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
