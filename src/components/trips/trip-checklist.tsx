"use client";

import { useMemo } from "react";
import { BedDouble, CalendarX2, Check, Clock, Home, MapPinOff, Ticket, TriangleAlert } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { tripHealth, type HealthKind } from "@/features/trips/health";
import type { Trip } from "@/features/trips/schema";

const icon: Record<HealthKind, typeof Check> = {
  oneWay: Home, homeLong: Clock, passOver: Ticket,
  stays: BedDouble, reservations: Ticket, orphanPlans: CalendarX2, orphanStays: MapPinOff, stayDates: CalendarX2, estimated: TriangleAlert, longDays: Clock,
};

/** A calm "what's left" summary: only real gaps in the user's own plan, each one click away. */
export function TripChecklist({ trip, onGo }: { trip: Trip; onGo: (tab: "route" | "days" | "bookings") => void }) {
  const { t } = useI18n();
  const c = t.checklist;
  const health = useMemo(() => tripHealth(trip), [trip]);
  if (!trip.stops.length) return null;
  if (!health.items.length)
    return (
      <p className="mb-6 flex items-center gap-2 text-sm text-forest-light" role="status">
        <Check className="size-4" aria-hidden /> {c.allGood}
      </p>
    );
  return (
    <section className="mb-6" aria-labelledby="todo-h">
      <h2 id="todo-h" className="font-mono text-[11px] uppercase tracking-[0.16em] text-sand">{c.title(health.items.length)}</h2>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {health.items.map((it) => {
          const Icon = icon[it.kind];
          const warn = it.kind === "passOver" || it.kind === "oneWay" || it.kind === "orphanPlans" || it.kind === "orphanStays" || it.kind === "stayDates";
          return (
            <li key={it.kind}>
              <button type="button" onClick={() => onGo(it.tab)} className="group flex w-full items-center gap-3 py-2.5 text-left text-sm">
                <Icon className={warn ? "size-4 shrink-0 text-signal" : "size-4 shrink-0 text-muted"} aria-hidden />
                <span className="flex-1 text-ink">{c.items[it.kind](it.count)}</span>
                <span className="text-xs text-muted group-hover:text-night">{c.go[it.tab]} →</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
