"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { evaluate } from "@/features/rail/engine";
import { tripActions } from "@/features/trips/store";
import { StatusTag } from "@/components/ui/status-tag";
import { cn } from "@/lib/utils";
import { wsCopy } from "../workspace-copy";
import { TravelCard } from "../travel-card";
import { PassSection } from "../pass-section";
import { SavedRoutes } from "../saved-routes";
import { ImprovePanel, useHours } from "../route-insights";
import { TicketCard } from "../ticket-card";
import { toast } from "@/features/ui/toast";
import type { WorkspaceCtx } from "../trip-workspace";
import { Section, linkCls } from "./ui";

/** Rail legs (indicative engine data + the user's own train details), tickets, pass and alternative routes. */
export function TransportTab({ trip, route, order, setOrder, selected, rowRef }: WorkspaceCtx) {
  const { t, locale } = useI18n();
  const c = useCopy(wsCopy);
  const tr = c.tr;
  const hours = useHours();
  const [improve, setImprove] = useState(false);
  const metrics = useMemo(() => evaluate(route.map((p) => p.destination.id)), [route]);
  const onLeg = (b: (typeof trip.bookings)[number]) => b.kind === "train" && route.slice(1).some((p) => b.destinationId === p.destination.id && b.date === p.arrival);
  const allTickets = trip.bookings.filter((b) => b.kind === "train" || b.kind === "pass");
  // Tickets that belong to a leg are shown on that leg; the rest (pass, other trains) here.
  const tickets = allTickets.filter((b) => !onLeg(b)).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  const nights = trip.stops.reduce((a, s) => a + s.nights, 0);
  const travelDays = new Set(route.slice(1).map((p) => p.arrival)).size;
  const stale = trip.trainDetails.filter((d) => !metrics.legs.some((l) => l.from === d.fromId && l.to === d.toId));
  const hub = `/hub?trip=${trip.id}&tab=transport`;

  if (route.length < 2) return <p className="pb-16 text-ink/80">{tr.empty}</p>;

  return (
    <div className="space-y-10 pb-16">
      <Section kicker={tr.title} aside={<Link href={hub} className="rounded-sm bg-rail px-3.5 py-1.5 text-sm font-medium text-white hover:bg-rail-dark">{tr.book} →</Link>}>
        <dl className="grid grid-cols-2 gap-4 border-y border-line py-4 sm:grid-cols-4">
          <div><dt className="meta text-muted">{tr.legs(metrics.legs.length)}</dt><dd className="mt-1 font-serif text-2xl text-night">{hours(metrics.total[0], metrics.total[1]).replace("≈ ", "≈ ")}</dd><dd className="text-xs text-muted">{tr.onTrain}</dd></div>
          <div><dt className="meta text-muted">{tr.changes}</dt><dd className="mt-1 font-serif text-2xl text-night">{metrics.transfers}</dd></div>
          <div><dt className="meta text-muted">{tr.reservations}</dt><dd className={cn("mt-1 font-serif text-2xl", metrics.reservations ? "text-signal" : "text-night")}>{metrics.reservations}</dd></div>
          <div><dt className="meta text-muted">{tr.nights}</dt><dd className="mt-1 font-serif text-2xl text-night">{metrics.legs.filter((l) => l.night).length}</dd></div>
        </dl>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 text-xs text-muted"><StatusTag status="indicative" /> {tr.intro}</p>

        <ol className="mt-6">
          {route.slice(1).map((p, i) => (
            <li key={p.stopId} ref={(el) => rowRef(i + 1, el)} className={cn("relative -ml-9 rounded-sm transition-colors", selected === i + 1 && "bg-paper/50")}>
              <p className="meta pl-9 pt-2 text-muted">{String(i + 1).padStart(2, "0")} · {dName(route[i].destination, locale)} → {dName(p.destination, locale)}</p>
              <TravelCard trip={trip} from={route[i].destination.id} to={p.destination.id} date={p.arrival} />
              {trip.bookings.filter((b) => b.kind === "train" && b.destinationId === p.destination.id && b.date === p.arrival).map((b) => (
                <div key={b.id} className="pb-2 pl-9"><TicketCard booking={b} compact /></div>
              ))}
            </li>
          ))}
        </ol>

        {stale.length > 0 && (
          <div className="mt-6 border-l-2 border-sand pl-4">
            <p className="font-medium text-night">{t.train.stale}</p>
            <p className="mt-1 text-sm text-ink/75">{t.train.staleBody}</p>
            <ul className="mt-3 space-y-1 text-sm">
              {stale.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3">
                  <span>{dName(destinationById[d.fromId], locale)} → {dName(destinationById[d.toId], locale)} · {formatDate(d.date, locale, { day: "numeric", month: "short" })} {d.departs}</span>
                  <button onClick={() => tripActions.removeTrainDetail(trip.id, d.id)} className="text-muted hover:text-signal">{t.train.remove}</button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>

      <Section kicker={tr.tickets}>
        {allTickets.length === 0 ? (
          <p className="text-sm text-muted">{tr.ticketsEmpty} <Link href={hub} className={linkCls}>{tr.book}</Link></p>
        ) : (
          <div className="space-y-3">{tickets.map((b) => <TicketCard key={b.id} booking={b} compact />)}</div>
        )}
      </Section>

      <Section kicker={tr.alternatives}>
        <p className="max-w-xl text-sm text-ink/80">{tr.alternativesBody}</p>
        {order.length >= 2 && (
          <button onClick={() => setImprove(true)} className="mt-4 rounded-sm border border-line px-3.5 py-1.5 text-sm text-night hover:border-night/50">{tr.improve}</button>
        )}
        <SavedRoutes trip={trip} />
      </Section>

      <PassSection trip={trip} travelDays={travelDays} tripDays={nights + 1} />

      <ImprovePanel
        open={improve}
        onClose={() => setImprove(false)}
        origin={trip.originId}
        stops={order}
        onApply={(next) => {
          const before = trip.stops;
          setOrder(next);
          tripActions.reorderStops(trip.id, next);
          toast(t.engine.applied, { actionLabel: t.journey.undo, action: () => tripActions.reorderStops(trip.id, before) });
        }}
      />
    </div>
  );
}
