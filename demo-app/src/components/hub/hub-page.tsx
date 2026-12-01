"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, BedDouble, CalendarDays, Luggage, Ticket, TrainFront } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { useTrips } from "@/features/trips/store";
import { tripHealth } from "@/features/trips/health";
import type { Trip } from "@/features/trips/schema";
import { destinationById } from "@/features/destinations/data";
import { bookableTrips, nextTrip, todayIso, tripEndDate, tripLegs } from "@/features/hub/book";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { hubCopy } from "./copy";
import { HUB_TABS, bookHref, fieldClass, useHubParams, DemoNotice, type HubTab } from "./parts";
import { TransportTab } from "./transport-tab";
import { StaysTab } from "./stays-tab";
import { ActivitiesTab } from "./activities-tab";
import { BookingsTab } from "./bookings-tab";


const TAB_ICON: Record<HubTab, typeof TrainFront> = { transport: TrainFront, stays: BedDouble, activities: CalendarDays, bookings: Ticket };

export function HubPage() {
  const c = useCopy(hubCopy);
  const { locale } = useI18n();
  const trips = useTrips();
  const { tab, tripId, set } = useHubParams();
  const bookable = useMemo(() => (trips ? bookableTrips(trips) : []), [trips]);
  const trip = useMemo(() => {
    if (!trips) return null;
    return trips.find((t) => t.id === tripId) ?? nextTrip(trips) ?? bookable[0] ?? null;
  }, [trips, tripId, bookable]);

  return (
    <div className="pb-16">
      <header className="relative overflow-hidden bg-pine text-night">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 pb-8 pt-10 sm:px-8 md:grid-cols-[1fr_auto] md:items-end md:pb-10 md:pt-14">
          <div>
            <p className="meta text-sand">{c.eyebrow}</p>
            <h1 className="mt-3 max-w-3xl font-serif text-[clamp(2rem,5vw,3.6rem)] leading-[1.02]">{c.title}</h1>
            <p className="mt-4 max-w-2xl text-ink">{c.lead}</p>
          </div>
          {trips && bookable.length > 0 && (
            <label className="block w-full text-sm text-muted md:w-72">
              {c.trip}
              <select
                value={trip?.id ?? ""}
                onChange={(e) => set({ trip: e.target.value || null, destination: null })}
                className={cn(fieldClass, "bg-surface")}
              >
                {bookable.map((t) => (
                  <option key={t.id} value={t.id} className="text-night">{t.name}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        {trips === null ? (
          <div className="mt-8 h-40 animate-pulse rounded-lg bg-surface" aria-busy="true" />
        ) : trip ? (
          <TripContext trip={trip} onTab={(t, dest) => set({ tab: t, destination: dest ?? null, trip: trip.id })} />
        ) : (
          <div className="mt-8 rounded-lg border border-line bg-paper p-6">
            <p className="text-ink">{c.noTrips}</p>
            <Link href="/plan" className="mt-4 inline-flex items-center gap-2 rounded-full bg-night px-5 py-2.5 text-sm text-deep">{c.planTrip} <ArrowRight className="size-4" aria-hidden /></Link>
          </div>
        )}

        <nav className="sticky top-16 z-20 -mx-4 mt-8 border-b border-line bg-deep/95 px-4 backdrop-blur sm:-mx-8 sm:px-8" aria-label={c.tabsLabel}>
          <div role="tablist" className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
            {HUB_TABS.map((t) => {
              const Icon = TAB_ICON[t];
              const on = t === tab;
              return (
                <button
                  key={t}
                  role="tab"
                  id={`hub-tab-${t}`}
                  aria-selected={on}
                  aria-controls={`hub-panel-${t}`}
                  onClick={() => set({ tab: t })}
                  className={cn("relative inline-flex h-12 shrink-0 items-center gap-2 px-3 text-sm transition-colors sm:px-4", on ? "font-medium text-night" : "text-muted hover:text-night")}
                >
                  <Icon className="size-4" aria-hidden /> {c.tabs[t]}
                  {on && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-rail" aria-hidden />}
                </button>
              );
            })}
          </div>
        </nav>

        <DemoNotice className="mt-5" />

        <section id={`hub-panel-${tab}`} role="tabpanel" aria-labelledby={`hub-tab-${tab}`} className="mt-6">
          {trips === null ? null : tab === "transport" ? (
            <TransportTab key={trip?.id ?? "none"} trip={trip} />
          ) : tab === "stays" ? (
            <StaysTab trip={trip} />
          ) : tab === "activities" ? (
            <ActivitiesTab trip={trip} />
          ) : (
            <BookingsTab trips={trips} />
          )}
        </section>
      </div>
    </div>
  );
}

function TripContext({ trip, onTab }: { trip: Trip; onTab: (t: HubTab, destination?: string) => void }) {
  const c = useCopy(hubCopy);
  const { locale } = useI18n();
  const health = useMemo(() => tripHealth(trip), [trip]);
  const legs = useMemo(() => tripLegs(trip), [trip]);
  const todo = legs.filter((l) => l.state === "todo");
  const days = Math.round((new Date(trip.startDate + "T12:00:00Z").getTime() - new Date(todayIso() + "T12:00:00Z").getTime()) / 86_400_000);
  const active = trip.bookings.filter((b) => b.status !== "cancelled").length;
  const name = (id: string) => destinationById[id]?.name[locale] ?? id;
  const firstCity = trip.stops.find((s) => s.nights > 0)?.destinationId;
  const cover = trip.cover || trip.stops[0]?.destinationId || "";

  return (
    <section className="mt-6 overflow-hidden rounded-md border border-line bg-paper md:grid md:grid-cols-[280px_1fr]" aria-labelledby="hub-next">
      <div className="relative h-36 md:h-auto">
        <Photo id={cover} alt="" className="absolute inset-0" sizes="280px" />
        <div className="absolute inset-0 bg-gradient-to-t from-shade/70 to-transparent md:bg-gradient-to-r" aria-hidden />
        <p className="meta absolute bottom-3 left-4 text-white/90">{c.startsIn(days)}</p>
      </div>
      <div className="p-5 md:p-6">
        <p className="meta text-muted">{c.nextTrip}</p>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="hub-next" className="font-serif text-2xl text-night md:text-3xl">{trip.name}</h2>
          <p className="font-mono text-xs text-muted">
            {formatDate(trip.startDate, locale, { day: "numeric", month: "short" })} – {formatDate(tripEndDate(trip), locale, { day: "numeric", month: "short", year: "numeric" })}
          </p>
        </div>
        <p className="mt-1 truncate text-sm text-muted">{[trip.originId, ...trip.stops.map((s) => s.destinationId)].map(name).join(" → ")}</p>

        <ul className="mt-4 flex flex-wrap gap-2 text-sm">
          {health.missingStays.length > 0 && (
            <li className="inline-flex items-center gap-1.5 rounded-full bg-rail/10 px-3 py-1 text-signal"><BedDouble className="size-3.5" aria-hidden /> {c.missingStays(health.missingStays.length)}</li>
          )}
          {todo.length > 0 && (
            <li className="inline-flex items-center gap-1.5 rounded-full bg-rail/10 px-3 py-1 text-signal"><TrainFront className="size-3.5" aria-hidden /> {c.missingRes(todo.length)}</li>
          )}
          <li className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1 text-forest"><Ticket className="size-3.5" aria-hidden /> {c.bookingsCount(active)}</li>
          {!health.missingStays.length && !todo.length && <li className="text-forest-light">{c.allSet}</li>}
        </ul>

        <div className="mt-4">
          <p className="meta text-muted">{c.quick}</p>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {health.missingStays.slice(0, 3).map((id) => (
              <button key={id} onClick={() => onTab("stays", id)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line px-3.5 text-sm text-night hover:border-night">
                <BedDouble className="size-4 text-signal" aria-hidden /> {c.bookStayIn(name(id))}
              </button>
            ))}
            {todo.slice(0, 2).map((l) => (
              <Link key={l.fromId + l.toId} href={bookHref("train", `${l.fromId}.${l.toId}`, { trip: trip.id, date: l.date })} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line px-3.5 text-sm text-night hover:border-night">
                <TrainFront className="size-4 text-signal" aria-hidden /> {c.reserveLeg(name(l.fromId), name(l.toId))}
              </Link>
            ))}
            {firstCity && (
              <button onClick={() => onTab("activities", firstCity)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line px-3.5 text-sm text-night hover:border-night">
                <CalendarDays className="size-4 text-signal" aria-hidden /> {c.findActivities(name(firstCity))}
              </button>
            )}
            <Link href={`/trips/${trip.id}`} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-night px-3.5 text-sm text-deep hover:bg-sand">
              <Luggage className="size-4" aria-hidden /> {c.openTrip}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
