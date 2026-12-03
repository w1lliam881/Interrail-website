"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { ArrowRight, BedDouble, CalendarDays, ChevronRight, Expand, MapPin, Pencil, Plus, Repeat, Sun, TrainFront, Wallet, X } from "lucide-react";
import { formatCurrency, formatDate, useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { useDestinationDetails } from "@/features/destinations/use-details";
import { buildRoute, tripEndDate } from "@/features/trips/route";
import { journeyLegs, passCheck, tripFocus } from "@/features/trips/journey";
import { estimateTrip } from "@/features/trips/estimate";
import { tripHealth } from "@/features/trips/health";
import { tripActions } from "@/features/trips/store";
import { budgetLevels, type Trip } from "@/features/trips/schema";
import { stayLinks, wikiUrl } from "@/features/links/external";
import { evaluate } from "@/features/rail/engine";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { TripMenu } from "./trip-menu";
import { useHours } from "./route-insights";
import { AdjustTrip } from "./adjust-trip";
import { HomewardPanel } from "./homeward-panel";
import { splitStops } from "@/features/trips/homeward";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false, loading: () => <div className="h-full w-full bg-[var(--map-land)]" /> });

const card = "rounded-lg bg-paper p-5 shadow-soft sm:p-6";
const cardTitle = "flex items-center gap-2 font-serif text-xl text-night";

/** The trip at a glance – the "personal travel guide" overview. Every number comes from the trip itself. */
export function TripDashboard({ trip, onOpen }: { trip: Trip; onOpen: (tab: "route" | "days" | "budget" | "bookings") => void }) {
  const { t, locale } = useI18n();
  const d = t.dash;
  const hours = useHours();
  const route = useMemo(() => buildRoute(trip), [trip]);
  const stops = route.slice(1);
  const origin = route[0]?.destination;
  const end = tripEndDate(trip);
  const roundTrip = trip.planning.roundTrip && stops.length > 0;
  const nights = trip.stops.reduce((a, s) => a + s.nights, 0);
  const legs = useMemo(() => journeyLegs(trip), [trip]);
  const metrics = useMemo(() => evaluate([trip.originId, ...trip.stops.map((s) => s.destinationId), ...(roundTrip ? [trip.originId] : [])]), [trip, roundTrip]);
  const est = useMemo(() => estimateTrip(trip), [trip]);
  const pass = useMemo(() => passCheck(trip), [trip]);
  const focus = useMemo(() => tripFocus(trip), [trip]);
  const money = (n: number) => formatCurrency(Math.round(n), trip.currency, locale);
  const cover = stops.find((p) => p.nights > 0)?.destination ?? origin;
  const fd = (iso: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => formatDate(iso, locale, o);
  const [adjust, setAdjust] = useState(false);
  const health = useMemo(() => tripHealth(trip), [trip]);
  const homeIds = useMemo(() => splitStops(trip).ids, [trip]);
  const places = stops.filter((p) => !homeIds.has(p.stopId ?? "")).length;

  if (!stops.length || !origin) return null;
  const points = [...route.map((p, i) => ({ lat: p.destination.lat, lon: p.destination.lon, label: dName(p.destination, locale), sub: i === 0 ? fd(p.arrival) : homeIds.has(p.stopId ?? "") ? t.homeward.onTheWay : t.story.nights(p.nights) })), ...(roundTrip ? [{ lat: origin.lat, lon: origin.lon, label: dName(origin, locale), ghost: true }] : [])];
  const mapLegs = metrics.legs.map((l) => ({ label: l.status === "estimated" ? "?" : hours(l.minutes[0], l.minutes[1]).replace("≈ ", ""), night: l.night, rough: l.status === "estimated" }));
  const perPerson = est.total / Math.max(1, est.people);
  const used = trip.budget > 0 ? Math.round((est.total / trip.budget) * 100) : null;

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Hero */}
      <header className="relative overflow-hidden rounded-lg text-white shadow-soft lg:col-span-12">
        {cover && <Photo id={cover.id} alt={dName(cover, locale)} priority sizes="100vw" className="absolute inset-0" />}
        <div className="absolute inset-0 bg-gradient-to-r from-deep/85 via-deep/45 to-deep/5" aria-hidden />
        <TripMenu trip={trip} light className="absolute right-4 top-4 z-10" />
        <div className="relative grid min-h-[22rem] gap-6 p-6 sm:p-10 lg:grid-cols-[1fr_20rem] lg:items-end">
          <div className="self-end">
            <p className="inline-flex rounded-full bg-deep/40 px-3 py-1 text-sm backdrop-blur">{trip.name}</p>
            <h1 className="mt-4 max-w-2xl font-serif text-[clamp(2.25rem,5vw,4rem)] leading-[1.02]">{pass.ok && roundTrip ? d.ready : d.taking}</h1>
            <p className="mt-3 text-white/85">{fd(trip.startDate, { day: "numeric", month: "long" })} – {fd(end, { day: "numeric", month: "long", year: "numeric" })}</p>
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-white/90">
              <li className="inline-flex items-center gap-2"><CalendarDays className="size-4" aria-hidden />{d.days(nights + 1)}</li>
              <li className="inline-flex items-center gap-2"><MapPin className="size-4" aria-hidden />{d.places(places)}</li>
              <li className="inline-flex items-center gap-2"><TrainFront className="size-4" aria-hidden />{d.travelDays(new Set(legs.map((l) => l.date)).size)}</li>
              <li className="inline-flex items-center gap-2"><Repeat className="size-4" aria-hidden />{roundTrip ? d.roundTrip : d.oneWay}</li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={() => onOpen("route")} className="inline-flex items-center gap-2 rounded-full bg-ivory px-5 py-3 text-sm font-medium text-deep hover:bg-white">{d.fullPlan} <ArrowRight className="size-4" aria-hidden /></button>
              <button onClick={() => setAdjust(true)} className="inline-flex items-center gap-2 rounded-full border border-white/50 px-5 py-3 text-sm font-medium text-white hover:bg-white/10"><Pencil className="size-4" aria-hidden /> {d.adjust}</button>
            </div>
          </div>
          {/* Budget card */}
          <section className="rounded-lg bg-paper/95 p-5 text-ink shadow-lift backdrop-blur" aria-labelledby="dash-budget">
            <h2 id="dash-budget" className="flex items-center gap-2 text-sm font-medium text-night"><Wallet className="size-4" aria-hidden /> {d.budget}</h2>
            <p className="mt-2 font-serif text-4xl text-night">≈ {money(perPerson)}</p>
            <p className="text-sm text-muted">{d.perPerson}{est.people > 1 && ` · ${d.total(money(est.total))}`}</p>
            {used !== null ? (
              <>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-line" role="img" aria-label={d.ofBudget(used, money(trip.budget))}>
                  <div className={cn("h-full rounded-full", used > 100 ? "bg-terracotta" : "bg-olive")} style={{ width: `${Math.min(100, used)}%` }} />
                </div>
                <p className="mt-2 text-xs text-muted">{d.ofBudget(used, money(trip.budget))}</p>
              </>
            ) : (
              <button onClick={() => onOpen("budget")} className="mt-3 text-xs text-muted underline decoration-line underline-offset-4 hover:text-night">{d.setBudget}</button>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <label className="sr-only" htmlFor="dash-level">{t.budget.levelLabel}</label>
              <select id="dash-level" value={trip.planning.budgetLevel} onChange={(e) => tripActions.update(trip.id, { planning: { ...trip.planning, budgetLevel: e.target.value as Trip["planning"]["budgetLevel"] } })}
                className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-night">
                {budgetLevels.map((lv) => <option key={lv} value={lv}>{t.budget.levels[lv]}</option>)}
              </select>
              <button onClick={() => onOpen("budget")} className="inline-flex items-center gap-1 text-sm font-medium text-leaf hover:underline">{d.budgetDetails} <ArrowRight className="size-3.5" aria-hidden /></button>
            </div>
          </section>
        </div>
      </header>

      {health.items.length > 0 && (
        <button onClick={() => onOpen("route")} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-mint px-5 py-3 text-left text-sm text-leaf lg:col-span-12">
          <span className="font-medium">{t.checklist.title(health.items.length)}</span>
          <span className="text-ink">{health.items.slice(0, 2).map((x) => t.checklist.items[x.kind](x.count)).join(" · ")}</span>
          <span className="ml-auto inline-flex items-center gap-1 font-medium">{t.checklist.go.route} <ArrowRight className="size-3.5" aria-hidden /></span>
        </button>
      )}

      {/* Timeline */}
      <section className={cn(card, "lg:col-span-4")} aria-labelledby="dash-plan">
        <div className="flex items-center justify-between gap-3">
          <h2 id="dash-plan" className={cardTitle}><MapPin className="size-5 text-leaf" aria-hidden /> {d.plan}</h2>
          <button onClick={() => onOpen("route")} className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1.5 text-xs font-medium text-leaf hover:bg-sage/60"><Pencil className="size-3.5" aria-hidden /> {d.edit}</button>
        </div>
        <ol className="relative mt-5">
          <span className="absolute bottom-6 left-[7px] top-6 w-0.5 bg-line" aria-hidden />
          <TimelineRow id={origin.id} title={dName(origin, locale)} badge={d.start} sub={`${fd(trip.startDate)} · ${d.departure}`} />
          {stops.map((p, i) => (
            <TimelineRow key={p.stopId ?? i} id={p.destination.id} title={dName(p.destination, locale)} href={`/app/discover/${p.destination.id}`} badge={homeIds.has(p.stopId ?? "") ? t.homeward.onTheWay : undefined}
              sub={p.nights > 0 ? `${fd(p.arrival)}–${fd(addDays(p.arrival, p.nights))} · ${t.story.nights(p.nights)}` : `${fd(p.arrival)} · ${d.passThrough}`}
              onRemove={() => p.stopId && tripActions.removeStop(trip.id, p.stopId)} removeLabel={`${t.app.builder.remove} – ${dName(p.destination, locale)}`} />
          ))}
          {roundTrip ? (
            <TimelineRow id={origin.id} title={d.homeTo(dName(origin, locale))} sub={`${fd(end)} · ${d.returnJourney}`} home />
          ) : (
            <li className="relative flex items-center gap-3 py-3 pl-7 text-sm">
              <span className="absolute left-0 top-1/2 size-4 -translate-y-1/2 rounded-full border-2 border-terracotta bg-paper" aria-hidden />
              <span className="text-muted">{d.noReturn}</span>
              <button onClick={() => tripActions.update(trip.id, { planning: { ...trip.planning, roundTrip: true } })} className="font-medium text-leaf underline underline-offset-4">{t.journey.addReturn}</button>
            </li>
          )}
        </ol>
      </section>

      {/* Map */}
      <div className="relative min-h-[22rem] overflow-hidden rounded-lg shadow-soft lg:col-span-5">
        <TripMap locale={locale} points={points} legs={mapLegs} legGeometry={metrics.legs.map((l) => ({ coords: l.geometry, kind: l.status }))} ariaLabel={d.map} legend={t.mapUi.legend} fitLabel={t.mapUi.fit} messages={t.mapUi} className="absolute inset-0" />
        <button onClick={() => onOpen("route")} className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-paper/95 px-3.5 py-2 text-xs font-medium text-night shadow-soft"><Expand className="size-3.5" aria-hidden /> {d.places(places)} · {d.openMap}</button>
      </div>

      {/* Next activity + budget split */}
      <div className="grid gap-5 lg:col-span-3">
        {focus && <NextActivity trip={trip} placeId={focus.point.destination.id} day={focus.day} onMore={() => onOpen("days")} />}
        <BudgetSplit est={est} money={money} onOpen={() => onOpen("budget")} />
      </div>

      {/* Today's plan */}
      {focus && <DayPlan trip={trip} placeId={focus.point.destination.id} day={focus.day} className="lg:col-span-5" />}

      {/* Stays at the next place */}
      {focus && <Stays trip={trip} placeId={focus.next.destination.id} arrival={focus.next.arrival} nights={focus.next.nights} className={roundTrip ? "lg:col-span-3" : "lg:col-span-4"} />}

      {/* The journey home – same data as the route tab */}
      {roundTrip && <HomewardPanel trip={trip} compact onEdit={() => onOpen("route")} className="lg:col-span-4" />}

      {/* Inspiration */}
      <Link href="/app/journeys" className={cn("group relative min-h-[12rem] overflow-hidden rounded-lg text-white shadow-soft", roundTrip ? "lg:col-span-12 lg:min-h-[10rem]" : "lg:col-span-3")}>
        <Photo id="hero-lagobianco" alt="" sizes="(max-width: 1024px) 100vw, 25vw" className="absolute inset-0" imgClassName="transition-transform duration-700 group-hover:scale-105" />
        <span className="absolute inset-0 bg-gradient-to-t from-deep/85 to-deep/10" aria-hidden />
        <span className="absolute inset-x-5 bottom-5">
          <span className="block font-serif text-2xl leading-tight">{d.nextAdventure}</span>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-ivory px-4 py-2 text-sm font-medium text-deep">{d.moreJourneys} <ArrowRight className="size-4" aria-hidden /></span>
        </span>
      </Link>

      {adjust && <AdjustTrip trip={trip} onClose={() => setAdjust(false)} />}
    </div>
  );

  function TimelineRow({ id, title, sub, badge, href, home, onRemove, removeLabel }: { id: string; title: string; sub: string; badge?: string; href?: string; home?: boolean; onRemove?: () => void; removeLabel?: string }) {
    const inner = (
      <>
        <Photo id={id} alt="" className="size-14 shrink-0 [&>div]:rounded-md" sizes="56px" />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2 font-serif text-lg leading-tight text-night">
            {title}
            {badge && <span className="rounded-full bg-mint px-2 py-0.5 font-sans text-[11px] font-medium text-leaf">{badge}</span>}
          </span>
          <span className="block text-sm text-muted">{sub}</span>
        </span>
      </>
    );
    return (
      <li className="group relative flex items-center gap-3 border-b border-line/60 py-3 pl-7 last:border-0">
        <span className={cn("absolute left-0 top-1/2 size-4 -translate-y-1/2 rounded-full border-2", home ? "border-forest bg-forest" : "border-forest bg-paper")} aria-hidden />
        {href ? <Link href={href} className="flex min-w-0 flex-1 items-center gap-3 hover:[&_span.font-serif]:text-leaf">{inner}<ChevronRight className="size-4 shrink-0 text-muted" aria-hidden /></Link> : <div className="flex min-w-0 flex-1 items-center gap-3">{inner}</div>}
        {onRemove && <button onClick={onRemove} aria-label={removeLabel} className="grid size-8 place-items-center rounded-full text-muted opacity-100 hover:bg-surface hover:text-signal [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus:opacity-100"><X className="size-4" aria-hidden /></button>}
      </li>
    );
  }
}

const addDays = (iso: string, n: number) => {
  const x = new Date(iso + "T12:00:00Z");
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};

/** A notable place (Wikidata) in the city you're in or heading to that isn't planned yet. */
function NextActivity({ trip, placeId, day, onMore }: { trip: Trip; placeId: string; day: string; onMore: () => void }) {
  const { t, locale } = useI18n();
  const d = t.dash;
  const details = useDestinationDetails(placeId);
  const place = destinationById[placeId];
  const planned = new Set(trip.activities.map((a) => a.refId).filter(Boolean));
  const next = details?.attractions.find((a) => !planned.has(a.qid));
  const label = next ? (locale === "sv" ? next.label.sv : next.label.en) : null;
  const wiki = next ? next.wiki[locale] ?? next.wiki.en : null;
  return (
    <section className="overflow-hidden rounded-lg bg-paper shadow-soft" aria-labelledby="dash-next">
      <h2 id="dash-next" className="flex items-center gap-2 px-5 pt-5 font-serif text-xl text-night"><Sun className="size-5 text-terracotta" aria-hidden /> {d.nextActivity}</h2>
      <div className="mx-5 mt-3 overflow-hidden rounded-md"><Photo id={placeId} alt="" className="[&>div]:aspect-[16/9]" sizes="320px" /></div>
      <div className="p-5 pt-3">
        {details === undefined ? <p className="text-sm text-muted">{d.loading}</p> : next && label ? (
          <>
            <p className="font-serif text-lg text-night">{label}</p>
            <p className="text-sm text-muted">{d.inPlace(dName(place, locale))}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button onClick={() => tripActions.saveActivity(trip.id, { destinationId: placeId, date: day, title: label, time: "", notes: "", url: wiki ?? "", source: "wikidata", refId: next.qid })}
                className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-sm font-medium text-ivory hover:bg-forest-dark"><Plus className="size-4" aria-hidden /> {d.addToDay}</button>
              {wiki && <a href={wiki} target="_blank" rel="noopener noreferrer" className="text-sm text-leaf underline underline-offset-4">{d.readMore}</a>}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted">{d.noIdeas(dName(place, locale))}</p>
        )}
        <button onClick={onMore} className="mt-3 inline-flex items-center gap-1 text-sm text-muted hover:text-night">{d.moreTips} <ArrowRight className="size-3.5" aria-hidden /></button>
      </div>
    </section>
  );
}

/** The day's plan in one place – add, remove; times are the user's own. */
function DayPlan({ trip, placeId, day, className }: { trip: Trip; placeId: string; day: string; className?: string }) {
  const { t, locale } = useI18n();
  const d = t.dash;
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const items = trip.activities.filter((a) => a.destinationId === placeId && a.date === day).sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
  const place = destinationById[placeId];
  return (
    <section className={cn(card, className)} aria-labelledby="dash-day">
      <h2 id="dash-day" className={cardTitle}><CalendarDays className="size-5 text-leaf" aria-hidden /> {d.dayPlan(dName(place, locale))} <span className="font-sans text-sm font-normal text-muted">{formatDate(day, locale, { weekday: "short", day: "numeric", month: "short" })}</span></h2>
      {items.length === 0 ? <p className="mt-3 text-sm text-muted">{d.emptyDay}</p> : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {items.map((a) => (
            <li key={a.id} className="group relative flex items-start gap-3 rounded-md bg-surface p-3">
              <span className="font-mono text-xs text-muted">{a.time || "—"}</span>
              <span className="min-w-0 flex-1 text-sm text-night">{a.url ? <a href={a.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{a.title}</a> : a.title}</span>
              <button onClick={() => tripActions.setActivities(trip.id, trip.activities.filter((x) => x.id !== a.id))} aria-label={`${t.app.builder.remove} – ${a.title}`} className="text-muted hover:text-signal"><X className="size-4" aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; tripActions.saveActivity(trip.id, { destinationId: placeId, date: day, title: title.trim(), time, notes: "", url: "", source: "user", refId: "" }); setTitle(""); setTime(""); }}>
        <label className="min-w-0 flex-1 text-xs text-muted">{d.newPlan}<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-night" /></label>
        <label className="text-xs text-muted">{d.time}<input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="mt-1 rounded-md border border-line bg-surface px-2 py-2 text-sm text-night" /></label>
        <button type="submit" disabled={!title.trim()} className="rounded-full bg-forest px-4 py-2 text-sm font-medium text-ivory hover:bg-forest-dark disabled:opacity-40">{d.add}</button>
      </form>
    </section>
  );
}

/** Where to stay next: honest search links with your dates, plus the model's rough nightly range per level. */
function Stays({ trip, placeId, arrival, nights, className }: { trip: Trip; placeId: string; arrival: string; nights: number; className?: string }) {
  const { t, locale } = useI18n();
  const d = t.dash;
  const place = destinationById[placeId];
  const est = estimateTrip({ ...trip, planning: { ...trip.planning, costs: {} } }).model(place.cc);
  const links = stayLinks(place, nights > 0 ? { checkIn: arrival, checkOut: addDays(arrival, nights), adults: trip.travellers } : { adults: trip.travellers });
  const saved = trip.stays.filter((s) => s.destinationId === placeId && s.bookingStatus !== "cancelled");
  const money = (n: number) => formatCurrency(n, trip.currency, locale);
  return (
    <section className={cn(card, className)} aria-labelledby="dash-stays">
      <h2 id="dash-stays" className={cardTitle}><BedDouble className="size-5 text-leaf" aria-hidden /> {d.stays(dName(place, locale))}</h2>
      {saved.length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm">{saved.map((s) => <li key={s.id} className="text-night">{s.name} <span className="text-muted">· {t.itinerary.statuses[s.bookingStatus]}</span></li>)}</ul>
      ) : (
        <p className="mt-3 text-sm text-muted">{d.stayRange(money(Math.round(est.stay * 0.8)), money(Math.round(est.stay * 1.4)))}</p>
      )}
      <ul className="mt-4 flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.id}><a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-sm text-night hover:border-forest">{l.label} ↗</a></li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">{d.stayNote}</p>
    </section>
  );
}

/** Estimated cost split by category – Warm Earth colours, estimates only. */
function BudgetSplit({ est, money, onOpen }: { est: ReturnType<typeof estimateTrip>; money: (n: number) => string; onOpen: () => void }) {
  const { t } = useI18n();
  const d = t.dash;
  const cats = [
    { k: "train", c: "var(--chart-1)" }, { k: "stay", c: "var(--chart-2)" }, { k: "food", c: "var(--chart-3)" },
    { k: "activities", c: "var(--chart-4)" }, { k: "local", c: "var(--chart-5)" }, { k: "other", c: "var(--chart-6)" },
  ] as const;
  const total = Object.values(est.byCategory).reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  const R = 36, C = 2 * Math.PI * R;
  return (
    <section className="rounded-lg bg-paper p-5 shadow-soft" aria-labelledby="dash-split">
      <h2 id="dash-split" className="font-serif text-xl text-night">{d.split}</h2>
      <div className="mt-3 flex items-center gap-4">
        <svg viewBox="0 0 100 100" className="size-28 shrink-0 -rotate-90" role="img" aria-label={d.split}>
          {cats.map(({ k, c }) => {
            const v = est.byCategory[k] / total;
            const seg = <circle key={k} cx="50" cy="50" r={R} fill="none" stroke={c} strokeWidth="18" strokeDasharray={`${v * C} ${C}`} strokeDashoffset={-acc * C} />;
            acc += v;
            return seg;
          })}
        </svg>
        <ul className="min-w-0 flex-1 space-y-1 text-xs">
          {cats.map(({ k, c }) => (
            <li key={k} className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: c }} aria-hidden />
              <span className="flex-1 text-ink">{d.cats[k]}</span>
              <span className="tabular-nums text-muted" title={money(est.byCategory[k])}>{Math.round((est.byCategory[k] / total) * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
      <button onClick={onOpen} className="mt-3 inline-flex items-center gap-1 text-sm text-muted hover:text-night">{d.estimateNote} <ArrowRight className="size-3.5" aria-hidden /></button>
    </section>
  );
}
