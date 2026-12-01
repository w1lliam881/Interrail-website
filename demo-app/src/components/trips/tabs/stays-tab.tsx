"use client";

import Link from "next/link";
import { useMemo } from "react";
import { formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { dName } from "@/features/destinations/util";
import { tripHealth } from "@/features/trips/health";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { wsCopy } from "../workspace-copy";
import { StayBlock } from "../day-by-day";
import { TicketCard } from "../ticket-card";
import type { WorkspaceCtx } from "../trip-workspace";
import { Section } from "./ui";

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Stays per destination: saved and booked ones, demo bookings, and nights still without a bed. */
export function StaysTab({ trip, route, selected, onSelect, rowRef }: WorkspaceCtx) {
  const { locale } = useI18n();
  const c = useCopy(wsCopy).st;
  const health = useMemo(() => tripHealth(trip), [trip]);
  const places = route.map((p, i) => ({ p, i })).slice(1).filter(({ p }) => p.nights > 0);
  const missingNights = places.filter(({ p }) => health.missingStays.includes(p.destination.id)).reduce((a, { p }) => a + p.nights, 0);
  const covered = places.length - new Set(health.missingStays).size;

  if (!places.length) return <p className="pb-16 text-ink/80">{c.empty}</p>;
  return (
    <div className="pb-16">
      <Section kicker={c.title} aside={<Link href={`/hub?trip=${trip.id}&tab=stays`} className="rounded-sm bg-rail px-3.5 py-1.5 text-sm font-medium text-white hover:bg-rail-dark">{c.book} →</Link>}>
        <p className="max-w-xl text-sm text-ink/80">{c.intro}</p>
        <p className={cn("meta mt-4", missingNights ? "text-signal" : "text-forest-light")}>
          {c.summary(covered, places.length)} · {missingNights ? c.missing(missingNights) : c.allCovered}
        </p>
      </Section>
      <ol className="mt-6 space-y-10">
        {places.map(({ p, i }) => {
          const missing = health.missingStays.includes(p.destination.id);
          const checkOut = addDays(p.arrival, p.nights);
          const names = new Set(trip.stays.filter((s) => s.destinationId === p.destination.id).map((s) => s.name.toLowerCase()));
          const demo = trip.bookings.filter((b) => b.kind === "accommodation" && b.destinationId === p.destination.id && !names.has(b.title.toLowerCase()));
          return (
            <li key={p.stopId} ref={(el) => rowRef(i, el)} data-stay={p.destination.id} className={cn("border-t pt-5", missing ? "border-signal/60" : "border-line", selected === i && "bg-paper/40")}>
              <button onClick={() => onSelect(i)} className="flex w-full items-center gap-4 text-left">
                <Photo id={p.destination.id} alt="" className="size-14 shrink-0 [&>div]:rounded-sm" sizes="56px" />
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-2xl leading-tight text-night">{dName(p.destination, locale)}</span>
                  <span className="text-sm text-muted">{formatDate(p.arrival, locale, { day: "numeric", month: "short" })} – {formatDate(checkOut, locale, { day: "numeric", month: "short" })} · {c.nights(p.nights)}</span>
                </span>
                <span className={cn("meta shrink-0", missing ? "text-signal" : "text-forest-light")}>{missing ? c.missing(p.nights) : `✓ ${c.covered}`}</span>
              </button>
              <StayBlock trip={trip} dest={p.destination} checkIn={p.arrival} checkOut={checkOut} />
              {demo.length > 0 && <div className="mt-3 space-y-2">{demo.map((b) => <TicketCard key={b.id} booking={b} compact />)}</div>}
              {missing && (
                <Link href={`/hub?trip=${trip.id}&tab=stays&destination=${p.destination.id}`} className="mt-3 inline-block text-sm text-night underline decoration-line underline-offset-4 hover:decoration-signal">
                  {c.book}: {dName(p.destination, locale)} →
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
