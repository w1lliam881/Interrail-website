"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Moon } from "lucide-react";
import { formatCurrency, formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { evaluate, getLeg } from "@/features/rail/engine";
import { tripHealth, type HealthKind } from "@/features/trips/health";
import { estimateTrip } from "@/features/trips/estimate";
import { tripStatus } from "@/features/trips/export";
import { passById } from "@/features/pass/catalog";
import { photos } from "@/features/destinations/photos";
import { Photo } from "@/components/ui/photo";
import { Avatar } from "@/components/ui/avatar";
import { StatusTag } from "@/components/ui/status-tag";
import { userById } from "@/features/demo/content/users";
import { cn } from "@/lib/utils";
import { wsCopy } from "../workspace-copy";
import { RecommendationList } from "../recommendation-list";
import { usePassName } from "../pass-section";
import { useHours } from "../route-insights";
import type { WorkspaceCtx, TabId } from "../trip-workspace";
import { Section, linkCls } from "./ui";

const healthTab: Record<HealthKind, TabId> = {
  stays: "stays", reservations: "transport", estimated: "transport", longDays: "itinerary", orphanPlans: "activities", orphanStays: "stays", stayDates: "stays",
};

export function OverviewTab({ trip, route, go, onSelect }: WorkspaceCtx) {
  const { t, locale } = useI18n();
  const c = useCopy(wsCopy);
  const o = c.ov;
  const hours = useHours();
  const passName = usePassName();
  const today = new Date().toISOString().slice(0, 10);
  const status = tripStatus(trip);
  const health = useMemo(() => tripHealth(trip), [trip]);
  const est = useMemo(() => estimateTrip(trip), [trip]);
  const metrics = useMemo(() => evaluate(route.map((p) => p.destination.id)), [route]);
  const money = (n: number) => formatCurrency(n, trip.currency, locale);

  const legs = route.slice(1).map((p, i) => ({ from: route[i].destination, to: p.destination, date: p.arrival, index: i + 1 }));
  const nextLeg = legs.find((l) => l.date >= today) ?? null;
  const upcoming = trip.activities.filter((a) => a.date && a.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 5);
  const nightLegs = metrics.legs.filter((l) => l.night).length;
  const resOpen = health.items.find((x) => x.kind === "reservations")?.count ?? 0;
  const pass = trip.pass ? passById[trip.pass.type] : null;
  const members = trip.group?.members.filter((m) => m.status === "joined") ?? [];

  if (!trip.stops.length)
    return (
      <div className="pb-16">
        <p className="max-w-md text-ink/80">{t.app.builder.empty}</p>
        <button onClick={() => go("itinerary")} className="mt-5 rounded-sm bg-rail px-4 py-2.5 text-sm font-medium text-white hover:bg-rail-dark">{t.app.builder.add}</button>
      </div>
    );

  return (
    <div className="space-y-10 pb-16">
      {status === "completed" ? (
        <Section kicker={c.status.completed} title={o.memories}>
          <p className="max-w-lg text-sm text-ink/80">{o.completedNote}</p>
          {trip.journal.some((j) => j.photos.length) && (
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {trip.journal.filter((j) => j.photos.length).slice(0, 4).map((j) => (
                <figure key={j.id}>
                  {photos[j.photos[0]] ? <Photo id={j.photos[0]} alt={j.title} className="aspect-square [&>div]:rounded-sm" sizes="160px" /> : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={j.photos[0]} alt={j.title} className="aspect-square w-full rounded-sm object-cover" />
                  )}
                  <figcaption className="mt-1 truncate text-xs text-muted">{j.title}</figcaption>
                </figure>
              ))}
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            <button onClick={() => go("journal")} className={linkCls}>{o.writeJournal} →</button>
            <Link href="/trips/passport" className={linkCls}>{o.passport} →</Link>
          </div>
        </Section>
      ) : (
        <Section kicker={o.reco} aside={<p className="max-w-xs text-xs text-muted">{o.recoBody}</p>}>
          <RecommendationList trip={trip} />
        </Section>
      )}

      {nextLeg && status !== "completed" && (
        <Section kicker={legs[0] === nextLeg ? o.nextDay1 : o.next}>
          {(() => {
            const leg = getLeg(nextLeg.from.id, nextLeg.to.id);
            const detail = trip.trainDetails.find((d) => d.fromId === nextLeg.from.id && d.toId === nextLeg.to.id);
            return (
              <button onClick={() => { onSelect(nextLeg.index); go("transport"); }} className="group grid w-full grid-cols-[1fr_auto_1fr] items-center gap-4 text-left">
                <span className="min-w-0">
                  <span className="meta block capitalize text-muted">{formatDate(nextLeg.date, locale, { weekday: "short", day: "numeric", month: "short" })}</span>
                  <span className="block truncate font-serif text-2xl text-night">{dName(nextLeg.from, locale)}</span>
                  {detail?.departs && <span className="font-mono text-sm text-ink">{detail.departs}</span>}
                </span>
                <span className="flex flex-col items-center text-xs text-muted">
                  <span className="whitespace-nowrap text-ink">{leg.night && <Moon className="mr-1 inline size-3" aria-hidden />}{hours(leg.minutes[0], leg.minutes[1])}</span>
                  <span className="my-1.5 h-px w-16 bg-line sm:w-28" aria-hidden />
                  <StatusTag status={detail ? "user" : leg.status} />
                </span>
                <span className="min-w-0 text-right">
                  <span className="meta block text-muted">{leg.transfers === 0 ? t.engine.direct : t.engine.changes(leg.transfers)}</span>
                  <span className="block truncate font-serif text-2xl text-night group-hover:text-signal">{dName(nextLeg.to, locale)}</span>
                  {detail?.arrives && <span className="font-mono text-sm text-ink">{detail.arrives}</span>}
                </span>
              </button>
            );
          })()}
        </Section>
      )}

      <div className="grid gap-10 border-t border-line pt-6 sm:grid-cols-2 sm:gap-8">
        <Section kicker={o.todo} className="border-t-0 pt-0">
          {health.items.length === 0 ? (
            <p className="text-sm text-forest-light">✓ {o.allGood}</p>
          ) : (
            <ul className="space-y-2">
              {health.items.map((it) => (
                <li key={it.kind}>
                  <button onClick={() => go(healthTab[it.kind])} className="group flex w-full items-baseline justify-between gap-3 text-left text-sm">
                    <span className={cn("text-ink", (it.kind === "orphanPlans" || it.kind === "orphanStays") && "text-signal")}>{t.checklist.items[it.kind](it.count)}</span>
                    <span className="shrink-0 text-xs text-muted group-hover:text-night">{c.tabs[healthTab[it.kind]]} →</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section kicker={o.important} className="border-t-0 pt-0">
          <ul className="space-y-2 text-sm text-ink">
            <li>{resOpen ? <span className="text-signal">{o.reservations(resOpen)}</span> : o.reservationsDone}</li>
            {nightLegs > 0 && <li>{o.night(nightLegs)}</li>}
            {metrics.longDays > 0 && <li>{o.longDays(metrics.longDays)}</li>}
            <li>{pass ? o.passYes(passName(pass)) : <button onClick={() => go("transport")} className="text-left text-muted hover:text-night">{o.passNo}</button>}</li>
          </ul>
          <p className="mt-3"><StatusTag status="indicative" /></p>
        </Section>
      </div>

      <div className="grid gap-10 border-t border-line pt-6 sm:grid-cols-2 sm:gap-8">
        <Section kicker={o.budget} className="border-t-0 pt-0">
          <p className="font-serif text-3xl text-night">≈ {money(est.total)}</p>
          <p className="mt-1 text-sm text-muted">
            {trip.budget > 0 ? o.budgetOf(money(est.total), money(trip.budget)) : o.noTarget} · <StatusTag status="estimated" />
          </p>
          {trip.budget > 0 && (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
              <div className={cn("h-full transition-[width] duration-500", est.total > trip.budget ? "bg-rail" : "bg-forest-light")} style={{ width: `${Math.min(100, (est.total / trip.budget) * 100)}%` }} />
            </div>
          )}
          <button onClick={() => go("budget")} className={cn(linkCls, "mt-3 inline-block")}>{o.openBudget} →</button>
        </Section>
        <Section kicker={o.upcoming} className="border-t-0 pt-0">
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted">{o.noUpcoming} <button onClick={() => go("activities")} className={linkCls}>{o.planSomething}</button></p>
          ) : (
            <ul className="space-y-2.5">
              {upcoming.map((a) => (
                <li key={a.id} className="grid grid-cols-[5.5rem_1fr] gap-3 text-sm">
                  <span className="meta pt-0.5 capitalize text-muted">{formatDate(a.date, locale, { weekday: "short", day: "numeric", month: "short" })}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-night">{a.time && <span className="mr-1.5 font-mono text-muted">{a.time}</span>}{a.title}</span>
                    <span className="block text-xs text-muted">{destinationById[a.destinationId] ? dName(destinationById[a.destinationId], locale) : ""}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section kicker={o.route} aside={members.length > 0 ? (
        <span className="flex items-center gap-2">
          {members.map((m) => <Avatar key={m.userId} userId={m.userId} size={26} name={userById[m.userId]?.name} />)}
        </span>
      ) : <span className="text-sm text-muted">{c.travellers(trip.travellers)}</span>}>
        <ol className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {route.slice(1).map((p, i) => (
            <li key={p.stopId} className="w-32 shrink-0">
              <button onClick={() => { onSelect(i + 1); go("itinerary"); }} className="group block w-full text-left">
                <Photo id={p.destination.id} alt="" className="aspect-[4/5] [&>div]:rounded-sm" imgClassName="transition-transform duration-500 group-hover:scale-[1.04]" sizes="128px" />
                <span className="meta mt-2 block text-muted">{String(i + 1).padStart(2, "0")} · {t.story.nights(p.nights)}</span>
                <span className="block truncate font-serif text-lg text-night group-hover:text-signal">{dName(p.destination, locale)}</span>
              </button>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}
