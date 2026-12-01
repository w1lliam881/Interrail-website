"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, BedDouble, CalendarDays, Ticket, TrainFront, FileText } from "lucide-react";
import { formatCurrency, formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { tripActions } from "@/features/trips/store";
import type { Booking, BookingKind, Trip } from "@/features/trips/schema";
import { destinationById } from "@/features/destinations/data";
import { cancelDemoBooking } from "@/features/hub/book";
import { toast } from "@/features/ui/toast";
import { cn } from "@/lib/utils";
import { hubCopy } from "./copy";
import { Chip } from "./parts";

const KIND_ICON: Record<BookingKind, typeof Ticket> = { train: TrainFront, accommodation: BedDouble, activity: CalendarDays, pass: Ticket, other: FileText };
type Filter = "all" | "upcoming" | "cancelled";

export function BookingsTab({ trips }: { trips: Trip[] }) {
  const c = useCopy(hubCopy);
  const [filter, setFilter] = useState<Filter>("all");
  const groups = useMemo(
    () =>
      [...trips]
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
        .map((t) => ({
          trip: t,
          list: [...t.bookings]
            .filter((b) => (filter === "all" ? true : filter === "cancelled" ? b.status === "cancelled" : b.status !== "cancelled"))
            .sort((a, b) => (a.date || "9").localeCompare(b.date || "9") || a.time.localeCompare(b.time)),
        }))
        .filter((g) => g.list.length),
    [trips, filter],
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="font-serif text-3xl text-night">{c.bkTitle}</h2>
          <p className="mt-1 text-sm text-muted">{c.bkLead}</p>
        </div>
        <div className="flex gap-1.5" role="group">
          {(["all", "upcoming", "cancelled"] as Filter[]).map((f) => (
            <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>{c.filter[f]}</Chip>
          ))}
        </div>
      </div>
      {groups.length === 0 && <p className="mt-6 text-muted">{c.noBookings}</p>}
      <div className="space-y-12 pt-8">
        {groups.map(({ trip, list }) => (
          <TripBookings key={trip.id} trip={trip} list={list} />
        ))}
      </div>
    </div>
  );
}

function TripBookings({ trip, list }: { trip: Trip; list: Booking[] }) {
  const c = useCopy(hubCopy);
  const { locale } = useI18n();
  const total = trip.bookings.filter((b) => b.status !== "cancelled").reduce((s, b) => s + (b.currency === trip.currency ? b.price : 0), 0);
  return (
    <section aria-labelledby={`bk-${trip.id}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 id={`bk-${trip.id}`} className="font-serif text-2xl text-night">{trip.name}</h3>
        <p className="flex items-center gap-4 text-sm text-muted">
          <span>{c.total}: <span className="font-mono text-night">{formatCurrency(total, trip.currency, locale)}</span></span>
          <Link href={`/trips/${trip.id}?tab=documents`} className="inline-flex items-center gap-1 text-signal hover:underline">{c.documents} <ArrowRight className="size-3.5" aria-hidden /></Link>
        </p>
      </header>
      <ul className="mt-4 grid gap-3 lg:grid-cols-2">
        {list.map((b) => <Voucher key={b.id} trip={trip} b={b} />)}
      </ul>
    </section>
  );
}

function Voucher({ trip, b }: { trip: Trip; b: Booking }) {
  const c = useCopy(hubCopy);
  const { locale } = useI18n();
  const Icon = KIND_ICON[b.kind];
  const cancelled = b.status === "cancelled";
  const place = b.destinationId ? destinationById[b.destinationId]?.name[locale] : "";
  const cancel = () => {
    const snap = { bookings: trip.bookings, stays: trip.stays, activities: trip.activities, trainDetails: trip.trainDetails, expenses: trip.expenses };
    cancelDemoBooking(trip.id, b.id);
    toast(c.cancelled, { actionLabel: c.undo, action: () => tripActions.update(trip.id, snap) });
  };
  return (
    <li className={cn("relative grid grid-cols-[84px_1fr] overflow-hidden rounded-md border border-line bg-paper", cancelled && "opacity-60")}>
      {/* Ticket stub */}
      <div className="flex flex-col items-center justify-center gap-1 border-r border-dashed border-line bg-surface px-2 py-4 text-center">
        <Icon className="size-5 text-signal" aria-hidden />
        <span className="meta text-muted">{c.kinds[b.kind]}</span>
        {b.date && <span className="font-mono text-sm text-night">{formatDate(b.date, locale, { day: "numeric", month: "short" })}</span>}
        {b.time && <span className="font-mono text-xs text-muted">{b.time}</span>}
      </div>
      <div className="min-w-0 p-4">
        <div className="flex items-start justify-between gap-3">
          <p className={cn("font-serif text-lg leading-snug text-night", cancelled && "line-through")}>{b.title}</p>
          <span className={cn("meta shrink-0", cancelled ? "text-muted" : b.status === "pending" ? "text-sand" : "text-forest-light")}>{c.status[b.status]}</span>
        </div>
        <p className="mt-1 text-xs text-muted">
          {[b.provider || (b.demo ? "" : c.userBooking), place, b.endDate && b.date ? `${formatDate(b.date, locale)} – ${formatDate(b.endDate, locale)}` : "", b.guests ? c.guests(b.guests) : ""].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            {b.reference && (
              <p className="text-xs text-muted">{c.reference} <span className="ml-1 font-mono text-sm tracking-wider text-night">{b.reference}</span></p>
            )}
            {b.price > 0 && (
              <p className="mt-0.5 font-mono text-sm text-night">
                {formatCurrency(b.price, b.currency, locale)} {b.demo && <span className="meta ml-1 text-sand">{c.demoPrice}</span>}
              </p>
            )}
          </div>
          {b.demo && !cancelled && (
            <button onClick={cancel} className="text-sm text-muted underline-offset-2 hover:text-signal hover:underline">{c.cancel}</button>
          )}
        </div>
      </div>
    </li>
  );
}
