"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeftRight, ArrowRight, Check, Clock, Moon, TrainFront, TriangleAlert } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import type { Trip } from "@/features/trips/schema";
import { destinationById } from "@/features/destinations/data";
import { nightCorridors, passOffers, trainOffer, type PassOffer } from "@/features/hub/catalog";
import { addDays, todayIso, tripLegs } from "@/features/hub/book";
import { StatusTag } from "@/components/ui/status-tag";
import { cn } from "@/lib/utils";
import { hubCopy } from "./copy";
import { DemoPrice, DestinationSelect, bookHref, fieldClass, fmtMinutes, fmtRange, labelClass } from "./parts";

export function TransportTab({ trip }: { trip: Trip | null }) {
  const c = useCopy(hubCopy);
  const { locale } = useI18n();
  const legs = useMemo(() => (trip ? tripLegs(trip) : []), [trip]);
  const first = legs.find((l) => l.state === "todo") ?? legs[0];
  const [from, setFrom] = useState(first?.fromId ?? "stockholm");
  const [to, setTo] = useState(first?.toId ?? "copenhagen");
  const [date, setDate] = useState(first?.date && first.date >= todayIso() ? first.date : addDays(todayIso(), 14));
  const [travellers, setTravellers] = useState(trip?.travellers ?? 1);
  const offer = useMemo(() => trainOffer(from, to, date), [from, to, date]);
  const currency = trip?.currency ?? (locale === "sv" ? "SEK" : "EUR");
  const hasPass = !!trip?.pass;
  const name = (id: string) => destinationById[id]?.name[locale] ?? id;

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="space-y-10 lg:col-span-8">
        {/* Search */}
        <section aria-labelledby="tr-search" className="rounded-md border border-line bg-paper p-5 md:p-6">
          <h2 id="tr-search" className="font-serif text-2xl text-night">{c.searchTrains}</h2>
          <form className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end" onSubmit={(e) => e.preventDefault()}>
            <label className={labelClass} htmlFor="tr-from">{c.fromLabel}
              <DestinationSelect id="tr-from" value={from} onChange={setFrom} />
            </label>
            <button type="button" onClick={() => { setFrom(to); setTo(from); }} className="mx-auto grid size-10 place-items-center rounded-full border border-line text-night hover:border-night sm:mb-0.5" aria-label={c.swap}>
              <ArrowLeftRight className="size-4" aria-hidden />
            </button>
            <label className={labelClass} htmlFor="tr-to">{c.toLabel}
              <DestinationSelect id="tr-to" value={to} onChange={setTo} />
            </label>
            <div className="grid grid-cols-2 gap-3 sm:col-span-3">
              <label className={labelClass}>{c.date}
                <input type="date" value={date} min={todayIso()} onChange={(e) => e.target.value && setDate(e.target.value)} className={fieldClass} />
              </label>
              <label className={labelClass}>{c.travellers}
                <input type="number" min={1} max={9} value={travellers} onChange={(e) => setTravellers(Math.min(9, Math.max(1, Number(e.target.value) || 1)))} className={fieldClass} />
              </label>
            </div>
          </form>
        </section>

        {/* Results */}
        <section aria-labelledby="tr-results" aria-live="polite">
          {!offer ? (
            <p className="text-muted">{c.noLeg}</p>
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 id="tr-results" className="font-serif text-2xl text-night md:text-3xl">{name(from)} <span className="text-signal">→</span> {name(to)}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                    <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden /> {c.typical}: <span className="font-mono text-ink">{fmtRange(offer.leg.minutes)}</span></span>
                    <span>{c.changes(offer.leg.transfers)}{offer.leg.viaNotes.length ? ` · ${c.via} ${offer.leg.viaNotes.join(", ")}` : ""}</span>
                    <StatusTag status={offer.leg.status} />
                  </p>
                </div>
                <p className={cn("rounded-full px-3 py-1 text-xs", offer.leg.reservation === "required" ? "bg-rail/10 text-signal" : "bg-mint text-forest")}>{c.reservation[offer.leg.reservation]}</p>
              </div>
              {offer.leg.kind === "rough" && <p className="mt-3 flex items-center gap-2 text-sm text-signal"><TriangleAlert className="size-4" aria-hidden /> {c.roughLeg}</p>}
              <p className="meta mt-5 text-sand" title={c.exampleTimesHelp}>{c.exampleTimes} · {formatDate(date, locale, { weekday: "short", day: "numeric", month: "short" })}</p>
              <p className="mt-1 text-xs text-muted">{c.exampleTimesHelp}</p>
              <ul className="mt-3 divide-y divide-line overflow-hidden rounded-md border border-line bg-paper">
                {offer.departures.map((d) => {
                  const perPerson = hasPass ? offer.reservationEur + (d.night ? offer.nightSupplementEur : 0) : offer.ticketEur + offer.reservationEur + (d.night ? offer.nightSupplementEur : 0);
                  return (
                    <li key={d.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3.5 sm:grid-cols-[auto_1fr_auto_auto] sm:gap-5">
                      <p className="font-mono text-lg text-night tabular-nums">
                        {d.departs} <span className="text-muted">→</span> {d.arrives}{d.nextDay && <sup className="ml-0.5 text-[10px] text-signal">{c.nextDay}</sup>}
                      </p>
                      <p className="col-span-2 row-start-2 text-sm text-muted sm:col-span-1 sm:row-start-auto">
                        <span className="text-ink">{fmtMinutes(d.minutes)}</span> · {d.operator} {d.train} · {c.changes(d.transfers)}
                        {d.night && <span className="ml-2 inline-flex items-center gap-1 text-sand"><Moon className="size-3.5" aria-hidden /> {c.nightTrain}</span>}
                      </p>
                      <DemoPrice eur={perPerson * travellers} currency={currency} className="row-start-1 col-start-2 sm:row-start-auto sm:col-start-auto" />
                      <Link
                        href={bookHref("train", offer.id, { trip: trip?.id, date, dep: d.id, travellers })}
                        className="col-span-2 inline-flex h-10 items-center justify-center rounded-full bg-rail px-4 text-sm font-medium text-white hover:bg-rail-dark sm:col-span-1"
                      >
                        {c.book}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {offer.leg.night && <p className="mt-2 flex items-center gap-1.5 text-xs text-sand"><Moon className="size-3.5" aria-hidden /> {c.nightSeasonal}</p>}
            </>
          )}
        </section>

        {/* Trip legs */}
        {trip && legs.length > 0 && (
          <section aria-labelledby="tr-legs">
            <h2 id="tr-legs" className="font-serif text-2xl text-night">{c.ticketsTitle}</h2>
            <p className="mt-1 text-sm text-muted">{c.ticketsLead}</p>
            <ol className="mt-4 space-y-2">
              {legs.map((l) => (
                <li key={l.fromId + l.toId + l.date} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-line bg-paper px-4 py-3">
                  <TrainFront className="size-4 shrink-0 text-muted" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-night">{name(l.fromId)} → {name(l.toId)}</p>
                    <p className="text-xs text-muted">
                      {formatDate(l.date, locale, { weekday: "short", day: "numeric", month: "short" })} · {fmtRange(l.leg.minutes)} · {c.reservation[l.leg.reservation]}
                      {l.ref && <span className="font-mono"> · {l.ref}</span>}
                    </p>
                  </div>
                  {l.state === "booked" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-mint px-3 py-1 text-xs text-forest"><Check className="size-3.5" aria-hidden /> {c.booked}</span>
                  ) : l.state === "notNeeded" ? (
                    <span className="text-xs text-muted">{c.notNeeded}</span>
                  ) : (
                    <Link href={bookHref("train", `${l.fromId}.${l.toId}`, { trip: trip.id, date: l.date })} className="inline-flex h-9 items-center gap-1 rounded-full border border-rail px-3.5 text-sm text-signal hover:bg-rail hover:text-white">
                      {c.reserve} <ArrowRight className="size-3.5" aria-hidden />
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      <aside className="space-y-10 lg:col-span-4">
        <PassSection trip={trip} currency={currency} />
        <section aria-labelledby="tr-night">
          <h2 id="tr-night" className="flex items-center gap-2 font-serif text-2xl text-night"><Moon className="size-5 text-sand" aria-hidden /> {c.nightTitle}</h2>
          <p className="mt-1 text-sm text-muted">{c.nightLead}</p>
          <ul className="mt-4 divide-y divide-line rounded-md border border-line bg-paper">
            {nightCorridors().slice(0, 10).map((n) => (
              <li key={n.fromId + n.toId}>
                <button
                  onClick={() => { setFrom(n.fromId); setTo(n.toId); document.getElementById("tr-results")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface"
                >
                  <span className="text-sm text-night">{name(n.fromId)} ↔ {name(n.toId)}</span>
                  <span className="flex items-center gap-2 font-mono text-xs text-muted">{fmtRange(n.minutes)} <StatusTag status="indicative" /></span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}

function PassSection({ trip, currency }: { trip: Trip | null; currency: string }) {
  const c = useCopy(hubCopy);
  const label = (p: PassOffer) =>
    p.option.kind === "flexi" ? c.flexi(p.option.travelDays!, p.option.months ?? 1) : c.continuous(p.option.days ? c.days(p.option.days) : c.months(p.option.months ?? 1));
  return (
    <section aria-labelledby="tr-pass" className="rounded-md border border-line bg-pine p-5 text-night md:p-6">
      <h2 id="tr-pass" className="font-serif text-2xl">{c.passTitle}</h2>
      <p className="mt-1 text-sm text-muted">{c.passLead}</p>
      <ul className="mt-4 space-y-2">
        {passOffers.map((p) => {
          const mine = trip?.pass?.type === p.id;
          return (
            <li key={p.id} className={cn("flex items-center justify-between gap-3 rounded-lg px-3 py-2.5", mine ? "bg-surface ring-1 ring-sand" : "bg-paper/40")}>
              <div className="min-w-0">
                <p className="text-sm">{label(p)}</p>
                {mine && <p className="meta text-sand">{c.yourPass}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span><DemoPrice eur={p.priceEur} currency={currency} prefix={c.from} /></span>
                <Link href={bookHref("pass", p.id, { trip: trip?.id })} className="inline-flex h-8 items-center rounded-full bg-rail px-3 text-xs font-medium text-white hover:bg-rail-dark" aria-label={`${c.book}: ${label(p)}`}>
                  {c.select}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
