"use client";

import { useMemo } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { useSyncState, useTrips } from "@/features/trips/store";
import { buildRoute, tripEndDate } from "@/features/trips/route";
import { createSampleTrip } from "@/features/trips/sample";
import { latestTrip } from "@/features/trips/select";
import { tripHealth } from "@/features/trips/health";
import { dName } from "@/features/destinations/util";
import type { Trip } from "@/features/trips/schema";
import { Photo } from "@/components/ui/photo";
import { LinkButton } from "@/components/ui/button";
import { SampleBadge } from "./sample-badge";
import { TripMenu } from "./trip-menu";
import { tripStatus, type TripStatus } from "@/features/trips/export";

export { latestTrip };

/** "My trips": an inspiring empty state, or the collection with the latest trip as a cover. */
export function TripsList() {
  const trips = useTrips();
  if (trips === null) return <div className="h-[70vh]" aria-busy="true" />;
  if (trips.length === 0) return <EmptyTrips />;
  const sorted = [...trips].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const rank: Record<TripStatus, number> = { ongoing: 0, upcoming: 1, draft: 2, completed: 3 };
  const lead = [...sorted].sort((a, b) => rank[tripStatus(a)] - rank[tripStatus(b)])[0];
  return <Collection lead={lead} rest={sorted.filter((x) => x.id !== lead.id)} />;
}

function EmptyTrips() {
  const { t, locale } = useI18n();
  const router = useRouter();
  return (
    <section className="relative min-h-[calc(100svh-4rem)] overflow-hidden text-white">
      <Photo id="hero-lagobianco" alt="Lago Bianco, Bernina" priority sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} />
      <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/50 to-deep/10" aria-hidden />
      <div className="relative mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl flex-col justify-end px-4 pb-28 sm:px-8 md:pb-20">
        <h1 className="max-w-3xl font-serif text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95]">{t.app.empty.title}</h1>
        <p className="mt-5 max-w-lg text-lg text-white/80">{t.app.empty.body}</p>
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <LinkButton href="/app/trips/new" variant="signal" size="lg">{t.app.empty.create} <ArrowRight className="size-4" aria-hidden /></LinkButton>
          <button onClick={() => router.push(`/app/trips/${createSampleTrip(locale)}`)} className="text-white/85 underline underline-offset-4 hover:text-white">
            {t.app.empty.sample}
          </button>
        </div>
      </div>
    </section>
  );
}

function dateRange(trip: Trip, locale: "sv" | "en") {
  return `${formatDate(trip.startDate, locale, { day: "numeric", month: "short" })} – ${formatDate(tripEndDate(trip), locale, { day: "numeric", month: "short", year: "numeric" })}`;
}

function Collection({ lead, rest }: { lead: Trip; rest: Trip[] }) {
  const { t, locale } = useI18n();
  const { mode } = useSyncState();
  const leadRoute = buildRoute(lead);
  const cover = leadRoute[1]?.destination ?? leadRoute[0]?.destination;
  const days = Math.ceil((new Date(lead.startDate + "T00:00:00").getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-8 md:pt-12">
      <div className="flex items-end justify-between gap-4">
        <h1 className="font-serif text-4xl text-night sm:text-5xl md:text-6xl">{t.nav.trips}</h1>
        <Link href="/app/trips/new" className="inline-flex items-center gap-1.5 pb-2 text-sm font-medium text-night hover:text-signal">
          <Plus className="size-4" aria-hidden /> {t.app.trips.new}
        </Link>
      </div>

      <div className="relative mt-8">
      <TripMenu trip={lead} light className="absolute right-4 top-4 z-20" />
      <Link href={`/app/trips/${lead.id}`} className="group relative block h-[60svh] min-h-[380px] overflow-hidden rounded-sm text-white">
        {cover && (
          <Photo id={cover.id} alt={dName(cover, locale)} priority sizes="(max-width: 1280px) 100vw, 1280px" className="absolute inset-0" imgClassName="transition-transform duration-[1.4s] ease-out group-hover:scale-[1.03]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-deep/90 via-deep/25 to-transparent" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
          <p className="flex flex-wrap items-center gap-3 text-sm text-sand">
            {t.app.home.inDays(days)}
            {lead.isSample && <SampleBadge light />}
          </p>
          <h2 className="mt-2 max-w-3xl font-serif text-4xl leading-[1.02] sm:text-6xl">{lead.name}</h2>
          <p className="mt-3 text-white/75">{dateRange(lead, locale)}</p>
          <p className="mt-1 max-w-2xl truncate text-white/70">{leadRoute.map((p) => dName(p.destination, locale)).join(" — ")}</p>
        </div>
      </Link>
      </div>
      <ContinueStrip trip={lead} />

      {(["ongoing", "upcoming", "draft", "completed"] as TripStatus[]).map((st) => {
        const group = rest.filter((x) => tripStatus(x) === st);
        if (!group.length) return null;
        return (
          <section key={st} className="mt-14" aria-labelledby={`g-${st}`}>
            <h2 id={`g-${st}`} className="border-b border-line pb-3 font-serif text-2xl text-night">{t.collection.groups[st]}</h2>
            <ul className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2">
              {group.map((trip) => {
                const route = buildRoute(trip);
                const c = route[1]?.destination ?? route[0]?.destination;
                return (
                  <li key={trip.id} className="relative">
                    <TripMenu trip={trip} light className="absolute right-3 top-3 z-20" />
                    <Link href={`/app/trips/${trip.id}`} className="group block">
                      {c && <Photo id={c.id} alt="" className="[&>div]:aspect-[16/10] [&>div]:rounded-sm" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 640px) 100vw, 50vw" />}
                      <p className="mt-4 flex items-center gap-2 text-sm text-muted">{dateRange(trip, locale)} {trip.isSample && <SampleBadge />}</p>
                      <h3 className="mt-1 font-serif text-3xl text-night transition-colors group-hover:text-signal">{trip.name}</h3>
                      <p className="mt-1 truncate text-sm text-ink/65">{route.map((p) => dName(p.destination, locale)).join(" — ")}</p>
                      <HealthLine trip={trip} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {mode === "local" && <p className="mt-12 text-sm text-muted">{t.app.localNotice}</p>}
    </div>
  );
}

const ago = (iso: string, locale: "sv" | "en") => {
  const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
  const rtf = new Intl.RelativeTimeFormat(locale === "sv" ? "sv-SE" : "en-GB", { numeric: "auto" });
  if (min < 60) return rtf.format(-Math.max(1, min), "minute");
  if (min < 60 * 24) return rtf.format(-Math.round(min / 60), "hour");
  return rtf.format(-Math.round(min / 1440), "day");
};

/** "Continue where you left off": when you last worked on the trip and what is still open. */
function ContinueStrip({ trip }: { trip: Trip }) {
  const { t, locale } = useI18n();
  const c = t.checklist;
  const h = useMemo(() => tripHealth(trip), [trip]);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line pb-5">
      <div className="min-w-0">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-sand">{c.continueTitle} · {c.edited(ago(trip.updatedAt, locale))}</p>
        <p className="mt-1 text-sm text-ink/85">
          {!trip.stops.length ? c.noStops : h.items.length ? h.items.slice(0, 2).map((x) => c.items[x.kind](x.count)).join(" · ") : c.allGood}
        </p>
      </div>
      <Link href={`/app/trips/${trip.id}`} className="inline-flex items-center gap-2 rounded-full bg-rail px-5 py-2.5 text-sm font-medium text-white hover:bg-forest-dark">{c.continue} →</Link>
    </div>
  );
}

function HealthLine({ trip }: { trip: Trip }) {
  const { t } = useI18n();
  const h = useMemo(() => tripHealth(trip), [trip]);
  if (!trip.stops.length) return <p className="mt-1 text-xs text-muted">{t.checklist.noStops}</p>;
  return <p className="mt-1 text-xs text-muted">{h.items.length ? t.checklist.title(h.items.length) : t.checklist.ready}</p>;
}
