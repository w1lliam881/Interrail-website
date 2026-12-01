"use client";

import Link from "next/link";
import { Suspense, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Plus } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { defineCopy, useCopy } from "@/i18n/copy";
import { useTrips } from "@/features/trips/store";
import { buildRoute, tripEndDate } from "@/features/trips/route";
import { createSampleTrip } from "@/features/trips/sample";
import { latestTrip, daysUntil, nextTrip, tripDayNumber, tripPhase, type TripPhase } from "@/features/trips/select";
import { tripHealth, tripProgress } from "@/features/trips/health";
import { unreadCount } from "@/features/trips/group";
import { passportStats } from "@/features/passport/achievements";
import { dName } from "@/features/destinations/util";
import type { Trip } from "@/features/trips/schema";
import { CreateGroupTripButton } from "@/components/group";
import { Photo } from "@/components/ui/photo";
import { AvatarStack } from "@/components/ui/avatar";
import { LinkButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TripMenu } from "./trip-menu";

export { latestTrip };

const copy = defineCopy({
  sv: {
    title: "Mina resor",
    newTrip: "Ny resa",
    tabs: { upcoming: "Kommande", planning: "Planering", completed: "Genomförda", group: "Gruppresor" },
    days: (n: number): string => (n === 1 ? "dag kvar" : "dagar kvar"),
    today: "Avresa idag",
    onTrip: (n: number) => `Dag ${n} – du är på resande fot`,
    planned: (p: number) => `${p} % planerat`,
    passport: "Ditt resepass",
    passportLine: (c: number, ci: number, km: string) => `${c} länder · ${ci} städer · ${km} km på räls`,
    open: "Öppna resan",
    empty: {
      upcoming: "Inga kommande resor. Planera nästa – eller boka något i en resa du redan har.",
      planning: "Inget på ritbordet just nu. Börja med en plats, ett land eller bara en känsla.",
      completed: "Inga genomförda resor än. När en resa är slut samlas den här – med minnen och stämplar i passet.",
      group: "Inga gruppresor än. Bjud in vänner och planera tillsammans – idéer, röster, delad budget och chatt.",
    },
    plan: "Planera en resa",
    onlyLead: "Din nästa resa ligger överst. Inga fler kommande resor just nu.",
    groupIntro: "Planera tillsammans: idéer och röster, delad budget och en chatt per resa.",
    members: (n: number) => (n === 1 ? "1 medlem" : `${n} medlemmar`),
    unread: (n: number) => (n === 1 ? "1 oläst" : `${n} olästa`),
    memories: (n: number) => (n === 1 ? "1 minne" : `${n} minnen`),
    open_: (n: number) => (n === 1 ? "1 sak kvar" : `${n} saker kvar`),
    ready: "Redo",
    noStops: "Inga stopp än",
    local: "Resorna sparas bara i den här webbläsaren (demo).",
  },
  en: {
    title: "My trips",
    newTrip: "New trip",
    tabs: { upcoming: "Upcoming", planning: "Planning", completed: "Completed", group: "Group trips" },
    days: (n: number) => (n === 1 ? "day to go" : "days to go"),
    today: "Leaving today",
    onTrip: (n: number) => `Day ${n} – you are on the road`,
    planned: (p: number) => `${p}% planned`,
    passport: "Your travel passport",
    passportLine: (c: number, ci: number, km: string) => `${c} countries · ${ci} cities · ${km} km by rail`,
    open: "Open trip",
    empty: {
      upcoming: "No upcoming trips. Plan the next one – or book something in a trip you already have.",
      planning: "Nothing on the drawing board right now. Start with a place, a country or just a feeling.",
      completed: "No completed trips yet. When a trip ends it gathers here – with memories and stamps in your passport.",
      group: "No group trips yet. Invite friends and plan together – ideas, votes, a shared budget and chat.",
    },
    plan: "Plan a trip",
    onlyLead: "Your next trip is at the top. No other upcoming trips right now.",
    groupIntro: "Plan together: ideas and votes, a shared budget and a chat per trip.",
    members: (n: number) => (n === 1 ? "1 member" : `${n} members`),
    unread: (n: number) => (n === 1 ? "1 unread" : `${n} unread`),
    memories: (n: number) => (n === 1 ? "1 memory" : `${n} memories`),
    open_: (n: number) => (n === 1 ? "1 thing left" : `${n} things left`),
    ready: "Ready",
    noStops: "No stops yet",
    local: "Trips are stored only in this browser (demo).",
  },
});

type Tab = TripPhase | "group";
const TABS: Tab[] = ["upcoming", "planning", "completed", "group"];

/** My Trips: the next trip up front, then Upcoming / Planning / Completed / Group trips. */
export function TripsList() {
  return (
    <Suspense fallback={<div className="h-[70vh]" aria-busy="true" />}>
      <List />
    </Suspense>
  );
}

const coverOf = (t: Trip) => t.cover || t.stops[0]?.destinationId || t.originId;

function List() {
  const trips = useTrips();
  const { locale } = useI18n();
  const c = useCopy(copy);
  const router = useRouter();
  const params = useSearchParams();
  const groups = useMemo(() => {
    const all = trips ?? [];
    const by: Record<Tab, Trip[]> = { upcoming: [], planning: [], completed: [], group: [] };
    for (const t of all) {
      by[tripPhase(t)].push(t);
      if (t.group) by.group.push(t);
    }
    by.upcoming.sort((a, b) => a.startDate.localeCompare(b.startDate));
    by.planning.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    by.completed.sort((a, b) => b.startDate.localeCompare(a.startDate));
    by.group.sort((a, b) => a.startDate.localeCompare(b.startDate));
    return by;
  }, [trips]);
  const stats = useMemo(() => passportStats(trips ?? []), [trips]);
  if (trips === null) return <div className="h-[70vh]" aria-busy="true" />;
  if (trips.length === 0) return <EmptyTrips />;

  const lead = nextTrip(trips);
  const asked = params.get("tab") as Tab | null;
  const others = groups.upcoming.filter((t) => t.id !== lead?.id);
  const tab: Tab = asked && TABS.includes(asked) ? asked : others.length ? "upcoming" : groups.planning.length ? "planning" : "upcoming";
  const list = groups[tab].filter((t) => !(tab === "upcoming" && lead && t.id === lead.id));

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-8 md:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-5xl text-night md:text-6xl">{c.title}</h1>
        <LinkButton href="/plan" variant="signal" size="sm" className="rounded-sm"><Plus className="size-4" aria-hidden /> {c.newTrip}</LinkButton>
      </div>

      {lead && <Lead trip={lead} />}

      <Link href="/trips/passport" className="group mt-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-y border-line py-4">
        <span className="font-serif text-xl text-night group-hover:text-signal">{c.passport}</span>
        <span className="text-sm text-muted">{c.passportLine(stats.countries.length, stats.cities.length, stats.km.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB"))}</span>
      </Link>

      <nav className="no-scrollbar mt-10 flex gap-6 overflow-x-auto border-b border-line" role="tablist">
        {TABS.map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => router.replace(`/trips?tab=${k}`, { scroll: false })}
            className={cn("relative -mb-px shrink-0 border-b-2 pb-3 text-base transition-colors", tab === k ? "border-rail text-night" : "border-transparent text-muted hover:text-night")}
          >
            {c.tabs[k]} <span className="ml-1 font-mono text-xs text-muted">{groups[k].length}</span>
          </button>
        ))}
      </nav>

      {tab === "group" && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-xl text-sm text-ink/80">{c.groupIntro}</p>
          <CreateGroupTripButton />
        </div>
      )}

      {list.length === 0 ? (
        <div className="mt-10 max-w-lg">
          <p className="font-serif text-2xl leading-snug text-night">{tab === "upcoming" && lead ? c.onlyLead : c.empty[tab]}</p>
          {tab !== "group" && <LinkButton href="/plan" variant="secondary" size="sm" className="mt-5 rounded-sm">{c.plan}</LinkButton>}
        </div>
      ) : (
        <ul className="mt-8 grid gap-x-8 gap-y-12 md:grid-cols-2">
          {list.map((t, i) => <TripCard key={t.id} trip={t} wide={i === 0 && list.length > 2} group={tab === "group"} />)}
        </ul>
      )}
      <p className="mt-14 text-xs text-muted">{c.local}</p>
    </div>
  );
}

function Lead({ trip }: { trip: Trip }) {
  const { locale } = useI18n();
  const c = useCopy(copy);
  const route = buildRoute(trip);
  const days = daysUntil(trip.startDate);
  const dayNo = tripDayNumber(trip);
  const pct = Math.round(tripProgress(trip).pct * 100);
  return (
    <div className="relative mt-8">
      <TripMenu trip={trip} light className="absolute right-4 top-4 z-20" />
      <Link href={`/trips/${trip.id}`} className="group relative grid min-h-[26rem] overflow-hidden rounded-sm text-white md:min-h-[32rem]" data-lead={trip.id}>
        <Photo id={coverOf(trip)} alt={trip.name} priority sizes="(max-width: 1280px) 100vw, 1280px" className="absolute inset-0" imgClassName="transition-transform duration-[1.4s] ease-out group-hover:scale-[1.03]" />
        <div className="absolute inset-0 bg-gradient-to-t from-shade via-shade/40 to-transparent" aria-hidden />
        <div className="relative mt-auto grid gap-6 p-6 sm:p-10 md:grid-cols-[1fr_auto] md:items-end">
          <div className="min-w-0">
            <p className="text-sm text-white/80">{formatDate(trip.startDate, locale, { day: "numeric", month: "long" })} – {formatDate(tripEndDate(trip), locale, { day: "numeric", month: "long", year: "numeric" })}</p>
            <h2 className="mt-2 max-w-3xl font-serif text-4xl leading-[1.02] sm:text-6xl">{trip.name}</h2>
            <p className="mt-3 max-w-2xl truncate text-white/75">{route.map((p) => dName(p.destination, locale)).join(" — ")}</p>
            <p className="mt-4 flex items-center gap-3 text-sm text-white/80">
              <span className="h-1 w-28 overflow-hidden rounded-full bg-white/25"><span className="block h-full bg-rail" style={{ width: `${pct}%` }} /></span>
              {c.planned(pct)}
            </p>
          </div>
          <div className="md:text-right">
            {dayNo ? (
              <p className="font-serif text-3xl">{c.onTrip(dayNo)}</p>
            ) : days <= 0 ? (
              <p className="font-serif text-3xl">{c.today}</p>
            ) : (
              <>
                <p className="font-serif text-7xl leading-none tabular-nums sm:text-8xl">{days}</p>
                <p className="mt-1 text-sm text-white/80">{c.days(days)}</p>
              </>
            )}
            <span className="mt-4 inline-flex items-center gap-2 text-sm text-white group-hover:underline">{c.open} <ArrowRight className="size-4" aria-hidden /></span>
          </div>
        </div>
      </Link>
    </div>
  );
}

function TripCard({ trip, wide, group }: { trip: Trip; wide: boolean; group: boolean }) {
  const { locale } = useI18n();
  const c = useCopy(copy);
  const route = buildRoute(trip);
  const health = useMemo(() => tripHealth(trip), [trip]);
  const pct = Math.round(tripProgress(trip).pct * 100);
  const phase = tripPhase(trip);
  const unread = unreadCount(trip);
  const members = trip.group?.members.filter((m) => m.status === "joined").map((m) => m.userId) ?? [];
  return (
    <li className={cn("relative", wide && "md:col-span-2")} data-trip={trip.id}>
      <TripMenu trip={trip} light className="absolute right-3 top-3 z-20" />
      <Link href={`/trips/${trip.id}${group ? "?tab=chat" : ""}`} className={cn("group grid gap-5", wide && "md:grid-cols-[3fr_2fr] md:items-end")}>
        <Photo id={coverOf(trip)} alt="" className={cn("[&>div]:rounded-sm", wide ? "aspect-[16/9]" : "aspect-[16/10]")} imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes={wide ? "(max-width: 768px) 100vw, 60vw" : "(max-width: 768px) 100vw, 50vw"} />
        <div className="min-w-0">
          <p className="text-sm text-muted">
            {formatDate(trip.startDate, locale, { day: "numeric", month: "short" })} – {formatDate(tripEndDate(trip), locale, { day: "numeric", month: "short", year: "numeric" })}
          </p>
          <h3 className={cn("mt-1 font-serif leading-tight text-night transition-colors group-hover:text-signal", wide ? "text-4xl" : "text-3xl")}>{trip.name}</h3>
          <p className="mt-1.5 truncate text-sm text-ink/70">{route.map((p) => dName(p.destination, locale)).join(" — ")}</p>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
            {members.length > 0 && <span className="inline-flex items-center gap-2"><AvatarStack ids={members} size={24} /> {c.members(members.length)}</span>}
            {unread > 0 && <span className="text-signal">{c.unread(unread)}</span>}
            {phase === "completed" ? (
              <span>{c.memories(trip.journal.length)}</span>
            ) : !trip.stops.length ? (
              <span>{c.noStops}</span>
            ) : (
              <>
                <span className="inline-flex items-center gap-2"><span className="h-1 w-16 overflow-hidden rounded-full bg-line"><span className="block h-full bg-rail" style={{ width: `${pct}%` }} /></span>{c.planned(pct)}</span>
                <span>{health.items.length ? c.open_(health.items.length) : c.ready}</span>
              </>
            )}
          </p>
        </div>
      </Link>
    </li>
  );
}

function EmptyTrips() {
  const { t, locale } = useI18n();
  const router = useRouter();
  return (
    <section className="relative min-h-[calc(100svh-4rem)] overflow-hidden text-white">
      <Photo id="hero-lagobianco" alt="Lago Bianco, Bernina" priority sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} />
      <div className="absolute inset-0 bg-gradient-to-t from-shade via-shade/50 to-shade/10" aria-hidden />
      <div className="relative mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl flex-col justify-end px-4 pb-28 sm:px-8 md:pb-20">
        <h1 className="max-w-3xl font-serif text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95]">{t.app.empty.title}</h1>
        <p className="mt-5 max-w-lg text-lg text-white/80">{t.app.empty.body}</p>
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <LinkButton href="/plan" variant="signal" size="lg" className="rounded-sm">{t.app.empty.create}</LinkButton>
          <button onClick={() => router.push(`/trips/${createSampleTrip(locale)}`)} className="text-white/85 underline underline-offset-4 hover:text-white">
            {t.app.empty.sample}
          </button>
        </div>
      </div>
    </section>
  );
}
