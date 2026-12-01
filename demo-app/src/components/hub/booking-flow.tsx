"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, CircleCheck, Clock, MapPin, Moon, ShieldCheck, TrainFront } from "lucide-react";
import { formatCurrency, formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { getTrip, tripActions, uid, useTrips } from "@/features/trips/store";
import type { Booking, Trip } from "@/features/trips/schema";
import { destinationById } from "@/features/destinations/data";
import {
  FIRST_CLASS_FACTOR, demoPrice, findActivity, findStay, findTrain, passOfferById, priceLevel,
  type HubKind,
} from "@/features/hub/catalog";
import {
  addDays, bookableTrips, confirmDemoBooking, defaultTripFor, legDate, nightsBetween, stayWindow, todayIso, tripHasDestination,
} from "@/features/hub/book";
import { Photo } from "@/components/ui/photo";
import { StatusTag } from "@/components/ui/status-tag";
import { cn } from "@/lib/utils";
import { hubCopy } from "./copy";
import { DemoNotice, Rating, fieldClass, fmtMinutes, fmtRange, labelClass } from "./parts";

const NEW = "__new";
type Line = { label: string; eur: number; note?: string };

export function BookingFlow({ kind, id }: { kind: HubKind; id: string }) {
  const c = useCopy(hubCopy);
  const f = c.flow;
  const { locale } = useI18n();
  const sp = useSearchParams();
  const trips = useTrips();

  // ── The offer ─────────────────────────────────────────────────────────
  const stay = kind === "stay" ? findStay(id) : null;
  const act = kind === "activity" ? findActivity(id) : null;
  const pass = kind === "pass" ? passOfferById[id] ?? null : null;
  const trainBase = kind === "train" ? findTrain(id) : null;
  const destinationId = stay?.destinationId ?? act?.destinationId ?? trainBase?.toId ?? "";
  const exists = !!(stay || act || pass || trainBase);

  // ── Choices ───────────────────────────────────────────────────────────
  const [step, setStep] = useState(0);
  const [variant, setVariant] = useState<string>(stay?.rooms[0].id ?? (kind === "activity" ? "shared" : "2nd"));
  const [checkIn, setCheckIn] = useState(addDays(todayIso(), 30));
  const [checkOut, setCheckOut] = useState(addDays(todayIso(), 32));
  const [date, setDate] = useState(sp.get("date") || addDays(todayIso(), 30));
  const [slot, setSlot] = useState(act?.slots[0] ?? "");
  const [dep, setDep] = useState(sp.get("dep") || "d0");
  const [guests, setGuests] = useState(Number(sp.get("travellers")) || 1);
  const [tripId, setTripId] = useState("");
  const [addDest, setAddDest] = useState(true);
  const [usePass, setUsePass] = useState(false);
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState<{ booking: Booking; trip: Trip } | null>(null);
  const [busy, setBusy] = useState(false);

  // Defaults from the trip, once trips are loaded.
  useEffect(() => {
    if (ready || trips === null) return;
    const tid = defaultTripFor(trips, sp.get("trip"), destinationId || null);
    const t = trips.find((x) => x.id === tid);
    setTripId(tid || NEW);
    if (t) {
      if (!sp.get("travellers")) setGuests(t.travellers);
      setUsePass(!!t.pass);
      if (kind === "stay" && destinationId) {
        const w = stayWindow(t, destinationId);
        if (w) (setCheckIn(w.checkIn), setCheckOut(w.checkOut));
        else (setCheckIn(addDays(t.startDate, 1)), setCheckOut(addDays(t.startDate, 3)));
      }
      if (kind === "activity" && destinationId) {
        const w = stayWindow(t, destinationId);
        if (w) setDate(w.nights > 1 ? addDays(w.checkIn, 1) : w.checkIn);
      }
      if (kind === "train" && trainBase && !sp.get("date")) {
        const ld = legDate(t, trainBase.fromId, trainBase.toId);
        if (ld) setDate(ld);
      }
      if (kind === "pass") setDate(t.startDate);
    }
    setReady(true);
  }, [trips, ready, sp, destinationId, kind, trainBase]);

  const train = useMemo(() => (kind === "train" && trainBase ? findTrain(id, date) : null), [kind, trainBase, id, date]);
  const departure = train?.departures.find((d) => d.id === dep) ?? train?.departures[0] ?? null;
  const trip = trips?.find((t) => t.id === tripId) ?? null;
  const currency = trip?.currency ?? (locale === "sv" ? "SEK" : "EUR");
  const dest = destinationId ? destinationById[destinationId] : null;
  const destName = dest?.name[locale] ?? "";
  const nights = nightsBetween(checkIn, checkOut);
  const room = stay?.rooms.find((r) => r.id === variant) ?? stay?.rooms[0];

  // ── Price (fictional demo prices, EUR → trip currency) ────────────────
  const lines: Line[] = useMemo(() => {
    if (stay && room) {
      const units = room.perPerson ? guests : Math.ceil(guests / room.sleeps);
      const lvl = dest ? priceLevel(dest) : 1;
      return [
        { label: `${room.name[locale]} · ${f.line.stay(nights, units)}`, eur: stay.nightEur * room.factor * nights * units },
        { label: f.line.tax, eur: Math.round(2.5 * lvl * 10) / 10 * guests * nights },
      ];
    }
    if (act) {
      const priv = variant === "private";
      const n = priv ? Math.max(guests, 2) : guests;
      return [{ label: `${act.title[locale]} · ${f.line.persons(n)}${priv ? ` · ${c.flow.selectOption}` : ""}`, eur: act.priceEur * n * (priv ? 1.6 : 1) }];
    }
    if (train && departure) {
      const first = variant === "1st";
      const out: Line[] = [];
      if (!usePass) out.push({ label: `${f.line.tickets(guests)} · ${first ? f.first : f.second}`, eur: train.ticketEur * (first ? 1.5 : 1) * guests });
      if (train.reservationEur) out.push({ label: f.line.reservation(guests), eur: train.reservationEur * (first ? 1.5 : 1) * guests });
      if (departure.night) out.push({ label: f.line.night(guests), eur: train.nightSupplementEur * guests });
      return out;
    }
    if (pass) {
      const first = variant === "1st";
      return [{ label: `${f.line.pass(guests)} · ${first ? f.first : f.second}`, eur: pass.priceEur * (first ? FIRST_CLASS_FACTOR : 1) * guests }];
    }
    return [];
  }, [stay, room, act, train, departure, pass, guests, nights, variant, usePass, locale, dest, f, c]);
  const total = lines.reduce((s, l) => s + demoPrice(l.eur, currency), 0);
  const money = (v: number) => formatCurrency(v, currency, locale);

  if (!exists) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="text-ink">{f.notFound}</p>
        <Link href="/hub" className="mt-6 inline-flex items-center gap-2 text-signal hover:underline"><ArrowLeft className="size-4" aria-hidden /> {f.backToHub}</Link>
      </div>
    );
  }

  const title = stay?.name ?? act?.title[locale] ?? (train ? `${destinationById[train.fromId]?.name[locale]} → ${destinationById[train.toId]?.name[locale]}` : pass ? `Interrail Global Pass · ${pass.option.kind === "flexi" ? c.flexi(pass.option.travelDays!, pass.option.months ?? 1) : c.continuous(pass.option.days ? c.days(pass.option.days) : c.months(pass.option.months ?? 1))}` : "");
  const photo = stay?.photo ?? act?.photo ?? (train ? train.toId : trip?.cover || "hero-landwasser");
  const provider = stay?.name ?? act?.provider ?? (departure ? departure.operator : "Interrail");
  const steps = f.steps;
  const last = steps.length - 1;
  const canNext =
    step === 2 ? (kind === "stay" ? nights > 0 && nights <= 30 : !!date) :
    step === 3 ? guests >= 1 && guests <= 9 :
    step === 4 ? !!tripId :
    true;

  const confirm = () => {
    if (busy || !trips) return;
    setBusy(true);
    let tid = tripId;
    const start = kind === "stay" ? checkIn : date;
    if (tid === NEW) {
      const t = tripActions.create({
        name: f.newTripName(destName || "Europa").slice(0, 80),
        startDate: start || addDays(todayIso(), 30),
        originId: kind === "train" && train ? train.fromId : "stockholm",
        budget: locale === "sv" ? 12000 : 1100,
        currency: locale === "sv" ? "SEK" : "EUR",
        preferences: [],
        travellers: guests,
        stops: destinationId ? [{ id: uid(), destinationId, nights: kind === "stay" ? Math.max(1, nights) : 2, note: "" }] : [],
      });
      tid = t.id;
    }
    const tripCurrency = trips.find((t) => t.id === tid)?.currency ?? (locale === "sv" ? "SEK" : "EUR");
    const price = lines.reduce((s, l) => s + demoPrice(l.eur, tripCurrency), 0);
    const booking = confirmDemoBooking(
      {
        kind, tripId: tid, title, provider, refId: `${kind}:${id}`.slice(0, 80), destinationId,
        date: kind === "stay" ? checkIn : date,
        endDate: kind === "stay" ? checkOut : "",
        time: kind === "activity" ? slot : kind === "train" ? departure?.departs ?? "" : "",
        guests, price,
        notes: lines.map((l) => l.label).join(" · "),
        addDestination: tid !== NEW && addDest,
        stay: stay ? { type: stay.type, checkIn, checkOut } : undefined,
        train: train && departure ? { fromId: train.fromId, toId: train.toId, departs: departure.departs, arrives: departure.arrives, operator: departure.operator, trainNumber: departure.train } : undefined,
        pass: pass ? { type: pass.id, validFrom: date } : undefined,
      },
      locale,
    );
    const t = booking ? getTrip(tid) : null;
    if (booking && t) setDone({ booking, trip: t });
    setBusy(false);
  };

  // ── Done ──────────────────────────────────────────────────────────────
  if (done) {
    return (
      <div className="mx-auto max-w-2xl px-4 pb-24 pt-10 sm:px-8 md:pt-16">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-md border border-line bg-paper">
          <div className="relative h-44 sm:h-56">
            <Photo id={photo} alt="" className="absolute inset-0" sizes="(max-width: 768px) 100vw, 672px" />
            <div className="absolute inset-0 bg-gradient-to-t from-shade via-shade/40 to-transparent" aria-hidden />
            <div className="absolute bottom-4 left-5 right-5">
              <p className="flex items-center gap-1.5 text-sm text-sand"><CircleCheck className="size-4" aria-hidden /> {f.doneTitle}</p>
              <h1 className="mt-1 font-serif text-3xl leading-tight text-white">{done.booking.title}</h1>
            </div>
          </div>
          <div className="m-4 rounded-sm bg-ivory p-5 text-deep sm:m-6">
            <p className="meta text-deep/60">{f.code}</p>
            <p className="mt-1 font-mono text-3xl tracking-[0.12em]" data-testid="confirmation-code">{done.booking.reference}</p>
            <p className="mt-3 border-t-2 border-dashed border-deep/20 pt-3 text-sm text-deep/80">{f.doneBody(done.trip.name)}</p>
          </div>
          <dl className="grid grid-cols-2 gap-4 p-5 text-sm sm:grid-cols-3 sm:p-6">
            <div><dt className="meta text-muted">{c.date}</dt><dd className="mt-1 text-night">{done.booking.date && formatDate(done.booking.date, locale, { day: "numeric", month: "short", year: "numeric" })}{done.booking.endDate && ` – ${formatDate(done.booking.endDate, locale, { day: "numeric", month: "short" })}`}{done.booking.time && ` · ${done.booking.time}`}</dd></div>
            <div><dt className="meta text-muted">{c.travellers}</dt><dd className="mt-1 text-night">{c.guests(done.booking.guests)}</dd></div>
            <div><dt className="meta text-muted">{f.total}</dt><dd className="mt-1 font-mono text-night">{formatCurrency(done.booking.price, done.booking.currency, locale)} <span className="meta text-sand">{c.demoPrice}</span></dd></div>
          </dl>
          <div className="flex flex-col gap-2 border-t border-line p-5 sm:flex-row sm:p-6">
            <Link href={`/trips/${done.trip.id}?tab=documents`} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-rail px-6 text-sm font-medium text-white hover:bg-rail-dark">{f.openInTrips} <ArrowRight className="size-4" aria-hidden /></Link>
            <Link href={`/hub?trip=${done.trip.id}`} className="inline-flex h-11 items-center justify-center rounded-full border border-line px-6 text-sm text-night hover:border-night">{f.bookMore}</Link>
          </div>
        </motion.div>
        <DemoNotice className="mt-4" />
      </div>
    );
  }

  // ── Steps ─────────────────────────────────────────────────────────────
  const opt = (on: boolean) => cn("flex w-full items-center justify-between gap-4 rounded-md border px-4 py-3.5 text-left transition-colors", on ? "border-night bg-surface" : "border-line hover:border-night/50");
  const Radio = ({ on }: { on: boolean }) => <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border", on ? "border-rail bg-rail text-white" : "border-line")} aria-hidden>{on && <Check className="size-3" />}</span>;

  const body = (() => {
    switch (step) {
      case 0: // Select
        if (stay) return (
          <fieldset><legend className="sr-only">{f.selectRoom}</legend>
            <div className="space-y-2">{stay.rooms.map((r) => (
              <button key={r.id} type="button" role="radio" aria-checked={variant === r.id} onClick={() => setVariant(r.id)} className={opt(variant === r.id)}>
                <span className="flex items-center gap-3"><Radio on={variant === r.id} /><span className="text-night">{r.name[locale]}</span></span>
                <span className="font-mono text-sm text-night">{money(demoPrice(stay.nightEur * r.factor, currency))} <span className="text-xs text-muted">{r.perPerson ? c.perPerson : ""} {c.perNight}</span></span>
              </button>))}
            </div></fieldset>
        );
        if (act) return (
          <div className="space-y-2">{(["shared", "private"] as const).map((v) => (
            <button key={v} type="button" role="radio" aria-checked={variant === v} onClick={() => setVariant(v)} className={opt(variant === v)}>
              <span className="flex items-center gap-3"><Radio on={variant === v} /><span className="text-night">{v === "shared" ? (locale === "sv" ? "Delad grupp" : "Shared group") : locale === "sv" ? "Privat (din grupp)" : "Private (your group)"}</span></span>
              <span className="font-mono text-sm text-night">{act.priceEur ? `${money(demoPrice(act.priceEur * (v === "private" ? 1.6 : 1), currency))} ${c.perPerson}` : c.free}</span>
            </button>))}
          </div>
        );
        return (
          <div className="space-y-4">
            <div className="space-y-2">{(["2nd", "1st"] as const).map((v) => (
              <button key={v} type="button" role="radio" aria-checked={variant === v} onClick={() => setVariant(v)} className={opt(variant === v)}>
                <span className="flex items-center gap-3"><Radio on={variant === v} /><span className="text-night">{v === "2nd" ? f.second : f.first}</span></span>
              </button>))}
            </div>
            {train && (
              <label className="flex items-center gap-3 text-sm text-ink">
                <input type="checkbox" checked={usePass} onChange={(e) => setUsePass(e.target.checked)} className="size-4 accent-[var(--color-rail)]" />
                {f.usePass}
              </label>
            )}
            {train && usePass && <p className="text-sm text-muted">{f.passCovers}</p>}
          </div>
        );
      case 1: // Details
        return (
          <div className="space-y-4 text-ink">
            {stay && (<>
              <p className="flex flex-wrap items-center gap-3 text-sm"><Rating value={stay.rating} /> <span className="inline-flex items-center gap-1 text-muted"><MapPin className="size-3.5" aria-hidden /> {stay.area[locale]}, {destName}</span></p>
              <p>{stay.blurb[locale]}</p>
              <div><p className="meta text-muted">{f.included}</p><ul className="mt-2 grid grid-cols-2 gap-1.5 text-sm">{stay.amenities.map((a) => <li key={a} className="flex items-center gap-2"><Check className="size-3.5 text-forest-light" aria-hidden /> {c.amenities[a]}</li>)}</ul></div>
              <p className="text-sm text-muted">{room?.name[locale]} · {c.stayTypes[stay.type]}</p>
            </>)}
            {act && (<>
              <p>{act.body[locale]}</p>
              <p className="flex flex-wrap items-center gap-3 text-sm text-muted"><span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden /> {c.hours(act.hours)}</span> · {act.provider} · {destName} <Rating value={act.rating} /></p>
            </>)}
            {train && (<>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="inline-flex items-center gap-1"><TrainFront className="size-4 text-muted" aria-hidden /> {c.typical}: <span className="font-mono">{fmtRange(train.leg.minutes)}</span></span>
                <span>{c.changes(train.leg.transfers)}</span><StatusTag status={train.leg.status} />
              </p>
              <p className="text-sm">{c.reservation[train.leg.reservation]}{train.leg.viaNotes.length ? ` · ${c.via} ${train.leg.viaNotes.join(", ")}` : ""}</p>
              {train.leg.night && <p className="flex items-center gap-1.5 text-sm text-sand"><Moon className="size-4" aria-hidden /> {c.nightSeasonal}</p>}
              <p className="text-xs text-muted">{c.exampleTimesHelp}</p>
            </>)}
            {pass && <p>{c.passLead}</p>}
            <p className="text-sm text-muted">{f.cancellation}</p>
          </div>
        );
      case 2: // Dates
        return (
          <div className="space-y-4">
            {kind === "stay" ? (
              <div className="grid grid-cols-2 gap-3">
                <label className={labelClass}>{f.checkIn}<input type="date" value={checkIn} onChange={(e) => { const v = e.target.value; if (!v) return; setCheckIn(v); if (checkOut <= v) setCheckOut(addDays(v, 1)); }} className={fieldClass} /></label>
                <label className={labelClass}>{f.checkOut}<input type="date" value={checkOut} min={addDays(checkIn, 1)} onChange={(e) => e.target.value && setCheckOut(e.target.value)} className={fieldClass} /></label>
                <p className="col-span-2 text-sm text-ink">{f.nights(nights)}{trip && destinationId && stayWindow(trip, destinationId) && <span className="text-muted"> · {f.fromTrip}</span>}</p>
              </div>
            ) : (
              <label className={cn(labelClass, "max-w-xs")}>{kind === "pass" ? f.validFrom : kind === "train" ? f.travelDate : c.date}
                <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={fieldClass} />
              </label>
            )}
            {act && (
              <fieldset><legend className={labelClass}>{f.timeSlot}</legend>
                <div className="mt-2 flex flex-wrap gap-2">{act.slots.map((s) => (
                  <button key={s} type="button" role="radio" aria-checked={slot === s} onClick={() => setSlot(s)} className={cn("h-10 rounded-md border px-4 font-mono text-sm", slot === s ? "border-night bg-night text-deep" : "border-line text-night hover:border-night")}>{s}</button>
                ))}</div>
              </fieldset>
            )}
            {train && (
              <fieldset><legend className={labelClass}>{f.selectDeparture} <span className="meta ml-1 text-sand">{c.exampleTimes}</span></legend>
                <div className="mt-2 space-y-2">{train.departures.map((d) => (
                  <button key={d.id} type="button" role="radio" aria-checked={departure?.id === d.id} onClick={() => setDep(d.id)} className={opt(departure?.id === d.id)}>
                    <span className="flex items-center gap-3"><Radio on={departure?.id === d.id} /><span className="font-mono text-night">{d.departs} → {d.arrives}{d.nextDay ? " +1" : ""}</span></span>
                    <span className="text-right text-xs text-muted">{fmtMinutes(d.minutes)} · {d.operator} {d.train}{d.night && <span className="ml-1 text-sand">· {c.nightTrain}</span>}</span>
                  </button>
                ))}</div>
              </fieldset>
            )}
          </div>
        );
      case 3: // Guests
        return (
          <div>
            <p className={labelClass} id="g-l">{f.guests}</p>
            <div className="mt-2 inline-flex items-center gap-4 rounded-md border border-line p-1.5" role="group" aria-labelledby="g-l">
              <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} className="grid size-10 place-items-center rounded-sm text-xl text-night hover:bg-surface" aria-label="−">−</button>
              <output className="w-8 text-center font-mono text-xl text-night" aria-live="polite">{guests}</output>
              <button type="button" onClick={() => setGuests((g) => Math.min(9, g + 1))} className="grid size-10 place-items-center rounded-sm text-xl text-night hover:bg-surface" aria-label="+">+</button>
            </div>
            <p className="mt-2 text-sm text-muted">{f.guestsHelp}</p>
          </div>
        );
      case 4: { // Trip
        const list = trips ? bookableTrips(trips) : [];
        return (
          <fieldset><legend className="sr-only">{f.whichTrip}</legend>
            <div className="space-y-2">
              {list.map((t) => (
                <button key={t.id} type="button" role="radio" aria-checked={tripId === t.id} onClick={() => setTripId(t.id)} className={opt(tripId === t.id)}>
                  <span className="flex min-w-0 items-center gap-3"><Radio on={tripId === t.id} />
                    <span className="min-w-0"><span className="block truncate text-night">{t.name}</span><span className="block text-xs text-muted">{formatDate(t.startDate, locale, { day: "numeric", month: "short", year: "numeric" })} · {t.stops.length} {locale === "sv" ? "stopp" : "stops"}</span></span>
                  </span>
                  {destinationId && tripHasDestination(t, destinationId) && <span className="meta shrink-0 text-forest-light">{destName}</span>}
                </button>
              ))}
              <button type="button" role="radio" aria-checked={tripId === NEW} onClick={() => setTripId(NEW)} className={opt(tripId === NEW)}>
                <span className="flex items-center gap-3"><Radio on={tripId === NEW} /><span className="text-night">{f.newTrip}{destName && <span className="text-muted"> · {f.newTripName(destName)}</span>}</span></span>
              </button>
            </div>
            {trip && destinationId && !tripHasDestination(trip, destinationId) && (
              <div className="mt-4 rounded-md border border-sand/40 p-4 text-sm">
                <p className="text-ink">{f.notInTrip(destName)}</p>
                <label className="mt-2 flex items-center gap-3 text-night">
                  <input type="checkbox" checked={addDest} onChange={(e) => setAddDest(e.target.checked)} className="size-4 accent-[var(--color-rail)]" /> {f.addDest(destName)}
                </label>
              </div>
            )}
          </fieldset>
        );
      }
      case 5: // Price
        return <PriceTable lines={lines} currency={currency} total={total} />;
      default: // Confirm
        return (
          <div className="space-y-5">
            <div className="rounded-md border-2 border-rail/60 bg-rail/10 p-5">
              <p className="flex items-center gap-2 font-serif text-2xl text-night"><ShieldCheck className="size-6 text-signal" aria-hidden /> {f.confirmBig}</p>
              <p className="mt-2 text-sm text-ink">{f.confirmBody}</p>
            </div>
            <PriceTable lines={lines} currency={currency} total={total} compact />
            <p className="text-sm text-muted">{trip ? trip.name : f.newTripName(destName)}</p>
          </div>
        );
    }
  })();

  const stepTitle = [step === 0 ? (stay ? f.selectRoom : kind === "activity" ? f.selectOption : f.selectClass) : "", f.details, steps[2], f.guests, f.whichTrip, f.priceTitle, f.confirmTitle][step] || steps[step];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-8 md:pt-10">
      <Link href={`/hub${trip ? `?trip=${trip.id}` : ""}`} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-night"><ArrowLeft className="size-4" aria-hidden /> {f.backToHub}</Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {/* Item header (mobile) */}
          <div className="flex items-center gap-4 lg:hidden">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-sm"><Photo id={photo} alt="" className="absolute inset-0" sizes="64px" /></div>
            <div className="min-w-0"><p className="meta text-sand">{c.flow.summary}</p><p className="truncate font-serif text-xl text-night">{title}</p></div>
          </div>

          {/* Stepper */}
          <div className="mt-6 lg:mt-0">
            <p className="meta text-muted" aria-live="polite">{f.stepOf(step + 1, steps.length)} · {steps[step]}</p>
            <ol className="mt-3 grid grid-cols-7 gap-1" aria-hidden>
              {steps.map((s, i) => <li key={s} className={cn("h-1 rounded-full", i <= step ? "bg-rail" : "bg-line")} title={s} />)}
            </ol>
            <ol className="mt-2 hidden grid-cols-7 gap-1 text-[11px] text-muted md:grid">
              {steps.map((s, i) => <li key={s} className={cn(i === step && "text-night")}>{s}</li>)}
            </ol>
          </div>

          <AnimatePresence mode="wait">
            <motion.section key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }} className="mt-8" aria-labelledby="flow-step-h">
              <h1 id="flow-step-h" className="font-serif text-3xl text-night">{stepTitle}</h1>
              <div className="mt-5">{body}</div>
            </motion.section>
          </AnimatePresence>

          {/* Action bar – sits above the mobile bottom navigation */}
          <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 -mx-4 mt-10 flex items-center justify-between gap-3 border-t border-line bg-deep/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:bg-transparent md:px-0 md:backdrop-blur-none">
            {step > 0 ? (
              <button type="button" onClick={() => setStep((s) => s - 1)} className="inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm text-night hover:bg-surface"><ArrowLeft className="size-4" aria-hidden /> {f.back}</button>
            ) : (
              <Link href={`/hub${trip ? `?trip=${trip.id}` : ""}`} className="inline-flex h-11 items-center rounded-full px-4 text-sm text-muted hover:text-night">{f.close}</Link>
            )}
            <span className="font-mono text-sm text-night md:hidden">{money(total)}</span>
            {step < last ? (
              <button type="button" disabled={!canNext || !ready} onClick={() => setStep((s) => s + 1)} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-night px-6 text-sm font-medium text-deep hover:bg-sand disabled:opacity-40">{f.next} <ArrowRight className="size-4" aria-hidden /></button>
            ) : (
              <button type="button" disabled={busy} onClick={confirm} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-rail px-6 text-sm font-medium text-white hover:bg-rail-dark disabled:opacity-40"><Check className="size-4" aria-hidden /> {f.confirm}</button>
            )}
          </div>
        </div>

        {/* Summary (desktop) */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 overflow-hidden rounded-md border border-line bg-paper">
            <div className="relative h-40"><Photo id={photo} alt="" className="absolute inset-0" sizes="340px" /><div className="absolute inset-0 bg-gradient-to-t from-shade/80 to-transparent" aria-hidden /><p className="meta absolute bottom-3 left-4 text-white/85">{destName || "Interrail"}</p></div>
            <div className="space-y-3 p-5 text-sm">
              <p className="font-serif text-xl leading-snug text-night">{title}</p>
              <dl className="space-y-1.5 text-ink">
                {kind === "stay" && <Row k={c.date} v={`${formatDate(checkIn, locale)} – ${formatDate(checkOut, locale)} · ${f.nights(nights)}`} />}
                {kind !== "stay" && <Row k={kind === "pass" ? f.validFrom : c.date} v={`${formatDate(date, locale, { day: "numeric", month: "short", year: "numeric" })}${kind === "activity" && slot ? ` · ${slot}` : ""}${kind === "train" && departure ? ` · ${departure.departs}` : ""}`} />}
                <Row k={c.travellers} v={c.guests(guests)} />
                <Row k={c.trip} v={tripId === NEW ? f.newTrip : trip?.name ?? "—"} />
              </dl>
              <div className="flex items-baseline justify-between border-t border-line pt-3">
                <span className="text-muted">{f.total}</span>
                <span className="text-right"><span className="font-mono text-lg text-night">{money(total)}</span><br /><span className="meta text-sand">{c.demoPrice}</span></span>
              </div>
            </div>
          </div>
          <DemoNotice className="mt-3" />
        </aside>
      </div>
    </div>
  );
}


function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="text-right text-night">{v}</dd></div>;
}

function PriceTable({ lines, currency, total, compact }: { lines: Line[]; currency: string; total: number; compact?: boolean }) {
  const c = useCopy(hubCopy);
  const { locale } = useI18n();
  return (
    <div className={cn("rounded-md border border-line bg-paper", compact ? "p-4" : "p-5")}>
      {!compact && <p className="meta text-sand">{c.demoNotice}</p>}
      <dl className={cn("divide-y divide-line text-sm", !compact && "mt-3")}>
        {lines.map((l) => (
          <div key={l.label} className="flex justify-between gap-4 py-2.5"><dt className="text-ink">{l.label}</dt><dd className="shrink-0 font-mono text-night">{formatCurrency(demoPrice(l.eur, currency), currency, locale)}</dd></div>
        ))}
        <div className="flex justify-between gap-4 py-2.5"><dt className="text-muted">{c.flow.line.fee}</dt><dd className="font-mono text-muted">{c.flow.line.feeValue}</dd></div>
        <div className="flex items-baseline justify-between gap-4 pt-3"><dt className="font-medium text-night">{c.flow.total}</dt><dd className="font-mono text-xl text-night">{formatCurrency(total, currency, locale)}</dd></div>
      </dl>
    </div>
  );
}
