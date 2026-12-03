"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, Reorder, useDragControls } from "framer-motion";
import { ArrowDown, ArrowLeft, ArrowUp, GripVertical, Minus, Plus, TrainFront, Trash2, X } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { tripActions, useTrip } from "@/features/trips/store";
import { buildRoute, tripEndDate, type RoutePoint } from "@/features/trips/route";
import { daysBetween, planShift } from "@/features/trips/dates";
import { journeyLegs, travelDayDates } from "@/features/trips/journey";
import type { Stop, Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DestinationPickerSheet } from "./destination-picker";
import { TripForm } from "./trip-form";
import { SampleBadge } from "./sample-badge";
import { DayByDay } from "./day-by-day";
import { ImprovePanel, useHours } from "./route-insights";
import { TravelCard } from "./travel-card";
import { PassSection } from "./pass-section";
import { BudgetView } from "./budget-view";
import { BookingsView } from "./bookings-view";
import { SavedRoutes } from "./saved-routes";
import { TripMenu } from "./trip-menu";
import { TripChecklist } from "./trip-checklist";
import { TripDashboard } from "./trip-dashboard";
import { HomewardPanel } from "./homeward-panel";
import { splitStops } from "@/features/trips/homeward";
import { edges } from "@/features/rail/network";
import { edgeLine } from "@/features/rail/geometry";
import { validateRoute } from "@/features/route/candidates";
import { Maximize2, Minimize2 } from "lucide-react";
import { CalendarDays, Clock } from "lucide-react";
import { evaluate } from "@/features/rail/engine";
import { ArrowDownUp } from "lucide-react";

const networkLines = edges.flatMap((e) => {
  const { coords } = edgeLine(e);
  if (coords.length < 2) return [];
  // Drawn along the (generalised) rail network, like the route. Corridors with a known night train get a night line too.
  return e.night ? [{ coords, night: false }, { coords, night: true }] : [{ coords, night: false }];
});

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false });

export function TripBuilder({ id }: { id: string }) {
  const trip = useTrip(id);
  const { t } = useI18n();
  if (trip === undefined) return <div className="h-[60vh]" aria-busy="true" />;
  if (trip === null)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="text-ink">{t.app.builder.notFound}</p>
        <Link href="/app/trips" className="mt-6 inline-block underline decoration-signal underline-offset-4">{t.app.builder.back}</Link>
      </div>
    );
  return <Journey trip={trip} />;
}

function Journey({ trip }: { trip: Trip }) {
  const { t, locale } = useI18n();
  const j = t.journey;
  const router = useRouter();
  // The main route is reordered here; the journey home is its own part (HomewardPanel) and always comes last.
  const { main, home } = useMemo(() => splitStops(trip), [trip]);
  const [order, setOrder] = useState<Stop[]>(main);
  const all = useMemo(() => [...order, ...home], [order, home]);
  // The overview (dashboard) is the default for a trip with places; an empty trip opens on the route to start adding.
  const [mode, setMode] = useState<"overview" | "route" | "days" | "budget" | "bookings">(trip.stops.length ? "overview" : "route");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [improveOpen, setImproveOpen] = useState(false);
  const rowRefs = useRef(new Map<number, HTMLElement>());
  const tabsRef = useRef<HTMLDivElement>(null);

  useEffect(() => setOrder(main), [main]);

  const route = useMemo(() => buildRoute({ ...trip, stops: all }), [trip, all]);
  const points = useMemo(() => route.map((p) => ({ lat: p.destination.lat, lon: p.destination.lon, label: dName(p.destination, locale) })), [route, locale]);
  const nights = all.reduce((a, s) => a + s.nights, 0);
  const inRoute = useMemo(() => new Set(order.map((s) => s.destinationId)), [order]);
  const cover = route[1]?.destination ?? route[0]?.destination;
  const end = tripEndDate({ ...trip, stops: all });
  const roundTrip = trip.planning.roundTrip && order.length > 0;
  const metrics = useMemo(
    () => evaluate([trip.originId, ...all.map((s) => s.destinationId), ...(roundTrip ? [trip.originId] : [])]),
    [trip.originId, all, roundTrip],
  );
  const hours = useHours();
  const travelDays = travelDayDates(journeyLegs({ ...trip, stops: all })).length;
  const tripDays = nights + 1;
  const mapPoints = useMemo(
    () => [
      ...route.map((p, i) => ({ ...points[i], sub: i === 0 ? formatDate(p.arrival, locale, { day: "numeric", month: "short" }) : i > order.length ? `${t.homeward.onTheWay} · ${t.homeward.nightsLabel(p.nights)}` : t.story.nights(p.nights) })),
      ...(roundTrip && route[0] ? [{ ...points[0], ghost: true }] : []),
    ],
    [route, points, locale, t, roundTrip, order.length],
  );
  const mapLegs = useMemo(
    () => metrics.legs.map((l) => ({ label: hours(l.minutes[0], l.minutes[1]).replace("≈ ", ""), night: l.night, rough: l.kind === "rough" })),
    [metrics, hours],
  );
  const [net, setNet] = useState({ day: false, night: false });
  const [bigMap, setBigMap] = useState(false);
  const issues = validateRoute(trip.originId, all, trip.startDate);
  const stale = trip.trainDetails.filter((d) => !metrics.legs.some((l) => l.from === d.fromId && l.to === d.toId));

  const applyOrder = (next: Stop[]) => {
    const before = trip.stops;
    setOrder(next);
    tripActions.reorderStops(trip.id, [...next, ...home]);
    toast(t.engine.applied, { actionLabel: j.undo, action: () => tripActions.reorderStops(trip.id, before) });
  };

  const select = (i: number) => {
    setSelected(i);
    rowRefs.current.get(i)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const removeStop = (s: Stop) => {
    const before = trip.stops;
    const name = dName(destinationById[s.destinationId], locale);
    tripActions.removeStop(trip.id, s.id);
    setSelected(null);
    toast(j.removed(name), { actionLabel: j.undo, action: () => tripActions.reorderStops(trip.id, before) });
  };

  const [announce, setAnnounce] = useState("");
  const move = (i: number, dir: -1 | 1) => {
    const k = i + dir;
    if (k < 0 || k >= order.length) return;
    const next = [...order];
    [next[i], next[k]] = [next[k], next[i]];
    setOrder(next);
    tripActions.reorderStops(trip.id, [...next, ...home]);
    setAnnounce(j.moved(dName(destinationById[next[k].destinationId], locale), k + 1));
    if (selected === i + 1) setSelected(k + 1);
  };

  const deleteTrip = () => {
    const snapshot = trip;
    tripActions.remove(trip.id);
    router.push("/app/trips");
    toast(j.tripDeleted, { actionLabel: j.undo, action: () => tripActions.restore(snapshot) });
  };

  useEffect(() => { if (mode === "overview" && !order.length) setMode("route"); }, [mode, order.length]);
  if (mode === "overview" && order.length) {
    return (
      <div className="mx-auto max-w-[96rem] px-4 pb-16 pt-6 sm:px-8">
        <Link href="/app/trips" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-night">
          <ArrowLeft className="size-4" aria-hidden /> {t.nav.trips}
        </Link>
        <div className="mb-6 mt-4 flex overflow-x-auto border-b border-line" role="tablist">
          {(["overview", "route", "days", "budget", "bookings"] as const).map((m) => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
              className={cn("relative -mb-px mr-6 shrink-0 whitespace-nowrap px-1 pb-3 font-serif text-lg transition-colors sm:text-xl", mode === m ? "text-night" : "text-muted hover:text-night")}>
              {m === "overview" ? j.modeOverview : m === "route" ? j.modeRoute : m === "days" ? j.modeDays : m === "budget" ? t.budget.tab : t.bookings.tab}
              {mode === m && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-forest" />}
            </button>
          ))}
        </div>
        <TripDashboard trip={trip} onOpen={(tab) => { setMode(tab); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
      </div>
    );
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(26rem,34rem)_1fr]">
      {/* Map – the journey, always in view */}
      <div className={cn("sticky top-16 z-20 border-b border-line transition-[height] duration-500 lg:order-2 lg:h-[calc(100svh-4rem)] lg:border-b-0 lg:border-l", bigMap ? "h-[72svh]" : mode === "budget" || mode === "bookings" ? "h-[20svh]" : "h-[36svh]")}>
        <TripMap
          locale={locale}
          points={mapPoints}
          legs={mapLegs}
          focus={selected}
          onSelect={select}
          ariaLabel={trip.name}
          legend={t.mapUi.legend}
          fitLabel={t.mapUi.fit}
          messages={t.mapUi}
          legGeometry={metrics.legs.map((l) => ({ coords: l.geometry, kind: trip.trainDetails.some((d) => d.fromId === l.from && d.toId === l.to) ? "user" : l.status }))}
          network={networkLines}
          showNetwork={net}
          className="h-full w-full"
        />
        <button
          onClick={() => setBigMap((v) => !v)}
          aria-pressed={bigMap}
          className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-paper/95 px-3 py-1.5 text-xs text-ink shadow-soft lg:hidden"
        >
          {bigMap ? <Minimize2 className="size-3.5" aria-hidden /> : <Maximize2 className="size-3.5" aria-hidden />} {bigMap ? t.checks.smallerMap : t.checks.biggerMap}
        </button>
        <div className="absolute bottom-3 right-12 z-10 hidden items-center gap-1 rounded-full bg-paper/95 p-1 text-xs shadow-soft backdrop-blur sm:flex" role="group" aria-label={t.train.network.label}>
          {(["day", "night"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setNet((n) => ({ ...n, [k]: !n[k] }))}
              aria-pressed={net[k]}
              className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors", net[k] ? "bg-forest text-ivory" : "text-ink hover:bg-surface")}
            >
              <span className={cn("h-0.5 w-4", k === "day" ? "bg-sand" : "border-t-2 border-dashed border-forest-light bg-transparent")} aria-hidden />
              {t.train.network[k]}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pb-16 pt-6 sm:px-8 lg:order-1 lg:border-r lg:border-line lg:px-8 lg:pt-8">
        <Link href="/app/trips" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-night">
          <ArrowLeft className="size-4" aria-hidden /> {t.nav.trips}
        </Link>

        {/* Cover */}
        <header className="relative mt-4 overflow-hidden rounded-md bg-paper text-white">
          {cover && <Photo id={cover.id} alt={dName(cover, locale)} sizes="(max-width: 1024px) 100vw, 50vw" className="absolute inset-0" />}
          <div className="absolute inset-0 bg-gradient-to-t from-deep/90 via-deep/40 to-deep/5" aria-hidden />
          <TripMenu trip={trip} light className="absolute right-3 top-3 z-10" />
          <div className="relative flex min-h-52 flex-col justify-end p-5 sm:p-6">
            {trip.isSample && <SampleBadge light className="mb-3 self-start" />}
            <h1 className="font-serif text-4xl leading-[1.02] sm:text-5xl">{trip.name}</h1>
            <p className="mt-2 text-white/80">
              {formatDate(trip.startDate, locale, { day: "numeric", month: "long" })} – {formatDate(end, locale, { day: "numeric", month: "long", year: "numeric" })}
            </p>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/75">
              <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden /> {t.summary.days(tripDays)}</span>
              <span className="inline-flex items-center gap-1.5"><TrainFront className="size-4" aria-hidden /> {t.summary.travelDays(travelDays)}</span>
              {metrics.legs.length > 0 && <span className="inline-flex items-center gap-1.5"><Clock className="size-4" aria-hidden /> {t.summary.onTrain(hours(metrics.total[0], metrics.total[1]))}</span>}
            </p>
            <button onClick={() => setEditing((v) => !v)} className="mt-4 self-start text-sm text-white/80 underline decoration-white/30 underline-offset-4 hover:decoration-white">
              {j.edit}
            </button>
          </div>
        </header>

        <AnimatePresence initial={false}>
          {editing && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-4 rounded-sm bg-paper p-5 shadow-soft">
                <TripForm
                  initial={{ name: trip.name, startDate: trip.startDate, originId: trip.originId, budget: trip.budget, currency: trip.currency, preferences: trip.preferences, travellers: trip.travellers }}
                  submitLabel={t.app.form.save}
                  onCancel={() => setEditing(false)}
                  onSubmit={(v) => {
                    const days = v.startDate !== trip.startDate ? daysBetween(trip.startDate, v.startDate) : 0;
                    tripActions.update(trip.id, v);
                    setEditing(false);
                    if (!days) return toast(j.saved);
                    const { patch, moved, booked } = planShift(trip, days);
                    // Offer – never force – to move the user's own dated plans along with the trip.
                    if (moved > 0) toast(j.datesMoved(days, moved, booked), { actionLabel: j.moveToo, action: () => tripActions.update(trip.id, patch) });
                    else if (booked > 0) toast(j.checkBooked(booked));
                    else toast(j.saved);
                  }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mode switch */}
        <div ref={tabsRef} className="mt-8 flex scroll-mt-24 overflow-x-auto border-b border-line" role="tablist">
          {(["overview", "route", "days", "budget", "bookings"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={cn("relative -mb-px mr-5 shrink-0 whitespace-nowrap px-1 pb-3 font-serif text-lg transition-colors sm:text-xl", mode === m ? "text-night" : "text-muted hover:text-night")}
            >
              {m === "overview" ? j.modeOverview : m === "route" ? j.modeRoute : m === "days" ? j.modeDays : m === "budget" ? t.budget.tab : t.bookings.tab}
              {mode === m && <motion.span layoutId="mode-underline" className="absolute inset-x-0 -bottom-px h-0.5 bg-rail" />}
            </button>
          ))}
        </div>

        {mode === "route" ? (
          <section className="mt-6" aria-label={j.modeRoute}>
            <TripChecklist trip={trip} onGo={(tab) => { setMode(tab); if (tab !== "route") tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }} />
            {issues.length > 0 && (
              <ul className="mb-5 space-y-1 rounded-md border border-sand/60 bg-sand/10 p-3 text-sm text-ink" role="status">
                {issues.map((x) => <li key={x}>{t.checks[x]}</li>)}
              </ul>
            )}
            {order.length > 0 && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
                <p className="max-w-[16rem] text-xs text-muted">{t.engine.legend}</p>
                {order.length >= 2 && (
                  <button onClick={() => setImproveOpen(true)} className="inline-flex items-center gap-1.5 rounded-full border border-night/20 px-3.5 py-1.5 text-sm font-medium text-night transition-colors hover:border-night">
                    <ArrowDownUp className="size-3.5 text-signal" aria-hidden /> {t.engine.improve}
                  </button>
                )}
              </div>
            )}
            <RouteRow
              refCb={(el) => el && rowRefs.current.set(0, el)}
              point={route[0]}
              selected={selected === 0}
              onSelect={() => setSelected(0)}
              label={j.departFrom(route[0] ? dName(route[0].destination, locale) : "")}
              sub={formatDate(trip.startDate, locale, { weekday: "long", day: "numeric", month: "long" })}
              dot="origin"
            />
            {order.length === 0 && <p className="py-6 pl-10 text-ink">{t.app.builder.empty}</p>}
            <p className="sr-only" aria-live="polite">{announce}</p>
            <Reorder.Group axis="y" values={order} onReorder={setOrder} as="ol">
              <AnimatePresence initial={false}>
                {order.map((s, i) => (
                  <StopRow
                    key={s.id}
                    stop={s}
                    index={i}
                    count={order.length}
                    point={route[i + 1]}
                    selected={selected === i + 1}
                    onSelect={() => setSelected(i + 1)}
                    refCb={(el) => el && rowRefs.current.set(i + 1, el)}
                    onDragEnd={() => tripActions.reorderStops(trip.id, [...order, ...home])}
                    onMove={(dir) => move(i, dir)}
                    onRemove={() => removeStop(s)}
                    tripId={trip.id}
                    prevId={i === 0 ? trip.originId : order[i - 1].destinationId}
                    trip={trip}
                  />
                ))}
              </AnimatePresence>
            </Reorder.Group>
            {order.length > 0 && roundTrip && (
              <div className="relative">
                <span className="absolute bottom-1/2 left-[8px] top-0 w-0.5 bg-line" aria-hidden />
                {/* The journey home: one travel card per train day, overnight stops in between – the same stops the map, dates and budget use. */}
                {[...home.map((s) => s.destinationId), trip.originId].map((to, k) => {
                  const fromId = k === 0 ? order[order.length - 1].destinationId : home[k - 1].destinationId;
                  const p = route[order.length + 1 + k];
                  return (
                    <div key={`${fromId}-${to}-${k}`}>
                      <TravelCard trip={trip} from={fromId} to={to} date={p ? p.arrival : end} part="return" />
                      {p && (
                        <div className="relative flex items-center gap-4 py-2 pl-1">
                          <span className="relative z-10 size-3.5 shrink-0 rounded-full border-[3px] border-olive bg-bg" aria-hidden />
                          <p className="flex-1 text-sm text-night">{dName(p.destination, locale)} <span className="text-muted">· {t.homeward.onTheWay} · {t.homeward.nightsLabel(p.nights)} · {formatDate(p.arrival, locale, { weekday: "short", day: "numeric", month: "short" })}</span></p>
                        </div>
                      )}
                    </div>
                  );
                })}
                <div className="relative flex items-center gap-4 pb-2 pl-1 pt-3">
                  <span className="relative z-10 size-3.5 shrink-0 rounded-full border-[3px] border-night bg-bg" aria-hidden />
                  <p className="flex-1 text-sm text-muted">{j.home(dName(destinationById[trip.originId], locale))} · <span className="text-ink">{formatDate(end, locale, { weekday: "long", day: "numeric", month: "long" })}</span></p>
                  <button onClick={() => tripActions.update(trip.id, { planning: { ...trip.planning, roundTrip: false } })} className="text-xs text-muted underline decoration-line underline-offset-4 hover:text-night">{j.removeReturn}</button>
                </div>
                <HomewardPanel trip={trip} className="mt-4" />
              </div>
            )}
            {order.length > 0 && !roundTrip && (
              <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2 pb-2 pl-1 pt-5">
                <span className="relative z-10 size-3.5 shrink-0 rounded-full bg-rail" aria-hidden />
                <p className="text-sm text-muted">{j.endsOneWay} · <span className="text-ink">{formatDate(end, locale, { weekday: "long", day: "numeric", month: "long" })}</span></p>
                <button onClick={() => tripActions.update(trip.id, { planning: { ...trip.planning, roundTrip: true } })} className="text-sm text-night underline decoration-signal underline-offset-4">{j.addReturn}</button>
              </div>
            )}
            <Button variant="signal" size="lg" className="mt-6 w-full sm:w-auto" onClick={() => setPickerOpen(true)}>
              <Plus className="size-4" aria-hidden /> {t.app.builder.add}
            </Button>
            {trip.isSample && <p className="mt-3 max-w-md text-sm text-muted">{t.sampleNote}</p>}
            {stale.length > 0 && (
              <div className="mt-8 rounded-md border border-sand/60 bg-sand/10 p-4">
                <p className="font-medium text-night">{t.train.stale}</p>
                <p className="mt-1 text-sm text-ink">{t.train.staleBody}</p>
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
            <SavedRoutes trip={trip} />
            <PassSection trip={trip} travelDays={travelDays} tripDays={tripDays} />
          </section>
        ) : mode === "days" ? (
          <DayByDay trip={trip} route={route} onSelect={select} />
        ) : mode === "budget" ? (
          <BudgetView trip={trip} />
        ) : (
          <BookingsView trip={trip} />
        )}

        <div className="mt-16 border-t border-line pt-6">
          <button onClick={deleteTrip} className="inline-flex items-center gap-2 text-sm text-muted hover:text-signal">
            <Trash2 className="size-4" aria-hidden /> {t.app.builder.deleteTrip}
          </button>
        </div>
      </div>

      <ImprovePanel open={improveOpen} onClose={() => setImproveOpen(false)} origin={trip.originId} stops={order} onApply={applyOrder} roundTrip={trip.planning.roundTrip} />

      <DestinationPickerSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        inRoute={inRoute}
        onAdd={(destId) => {
          tripActions.addStop(trip.id, destId);
          toast(j.added(dName(destinationById[destId], locale)));
        }}
        onAddCustom={(p) => {
          tripActions.addCustomStop(trip.id, { id: p.id, name: p.name, country: p.country, cc: p.cc, lat: p.lat, lon: p.lon });
          toast(j.added(p.name));
        }}
      />
    </div>
  );
}

/** Origin row (not reorderable). */
function RouteRow({ point, label, sub, selected, onSelect, refCb }: {
  point?: RoutePoint; label: string; sub: string; selected: boolean; onSelect: () => void; dot: "origin"; refCb: (el: HTMLElement | null) => void;
}) {
  if (!point) return null;
  return (
    <div ref={refCb} className="relative">
      <span className="absolute bottom-0 left-[8px] top-1/2 w-0.5 bg-line" aria-hidden />
      <button onClick={onSelect} className={cn("relative flex w-full items-center gap-4 rounded-sm py-3 pl-1 text-left transition-colors", selected && "bg-paper")}>
        <span className="relative z-10 size-3.5 shrink-0 rounded-full border-[3px] border-night bg-bg" aria-hidden />
        <span>
          <span className="block text-ink">{label}</span>
          <span className="block text-sm text-muted">{sub}</span>
        </span>
      </button>
    </div>
  );
}

function StopRow({
  stop, index, count, point, selected, onSelect, refCb, onDragEnd, onMove, onRemove, tripId, prevId, trip,
}: {
  stop: Stop; index: number; count: number; point?: RoutePoint; selected: boolean; onSelect: () => void;
  refCb: (el: HTMLElement | null) => void; onDragEnd: () => void; onMove: (dir: -1 | 1) => void; onRemove: () => void; tripId: string; prevId: string; trip: Trip;
}) {
  const { t, locale } = useI18n();
  const b = t.app.builder;
  const controls = useDragControls();
  const d = destinationById[stop.destinationId];
  if (!d || !point) return null;
  const name = dName(d, locale);
  const leave = new Date(point.arrival + "T12:00:00Z");
  leave.setUTCDate(leave.getUTCDate() + stop.nights);
  const dates =
    stop.nights > 0
      ? `${formatDate(point.arrival, locale, { day: "numeric", month: "short" })} – ${formatDate(leave.toISOString().slice(0, 10), locale, { day: "numeric", month: "short" })}`
      : formatDate(point.arrival, locale, { day: "numeric", month: "short" });

  return (
    <Reorder.Item
      value={stop}
      as="li"
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDragEnd}
      ref={refCb}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -24, transition: { duration: 0.2 } }}
      layout="position"
      className="group relative list-none"
    >
      <span className="absolute bottom-0 left-[8px] top-0 w-0.5 bg-line" aria-hidden />
      <TravelCard trip={trip} from={prevId} to={stop.destinationId} date={point.arrival} part={index === 0 ? "outbound" : "between"} />
      <div className={cn("relative grid grid-cols-[18px_1fr] items-center gap-x-3 gap-y-2 rounded-sm py-3 pl-1 pr-1 transition-colors sm:flex sm:gap-4 lg:grid lg:gap-x-3", selected ? "bg-paper" : "hover:bg-paper/60")}>
        <span className={cn("relative z-10 grid size-[18px] shrink-0 place-items-center rounded-full text-[10px] font-semibold transition-colors", selected ? "bg-rail text-white" : "bg-forest text-ivory")} aria-hidden>
          {index + 1}
        </span>
        <button onClick={onSelect} aria-pressed={selected} className="flex min-w-0 flex-1 items-center gap-3 text-left sm:gap-4">
          <Photo id={d.id} alt="" className="size-12 shrink-0 sm:size-14 [&>div]:rounded-sm" sizes="56px" />
          <span className="min-w-0">
            <span className="block font-serif text-xl leading-tight text-night [overflow-wrap:break-word] sm:text-2xl">{name}</span>
            <span className="block text-sm text-muted">{dates}</span>
          </span>
        </button>
        <div className="col-start-2 flex items-center justify-between gap-2 sm:contents lg:flex">
          <div className="flex items-center rounded-full border border-line sm:border-0 lg:border" role="group" aria-label={t.story.nights(stop.nights)}>
            <button className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-night disabled:opacity-30 sm:size-8" disabled={stop.nights <= 0} onClick={() => tripActions.updateStop(tripId, stop.id, { nights: stop.nights - 1 })} aria-label={`${b.nightsLess} – ${name}`}>
              <Minus className="size-3.5" aria-hidden />
            </button>
            <span className="w-[4.5rem] whitespace-nowrap text-center text-sm tabular-nums text-ink" aria-live="polite">{t.story.nights(stop.nights)}</span>
            <button className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-night disabled:opacity-30 sm:size-8" disabled={stop.nights >= 30} onClick={() => tripActions.updateStop(tripId, stop.id, { nights: stop.nights + 1 })} aria-label={`${b.nightsMore} – ${name}`}>
              <Plus className="size-3.5" aria-hidden />
            </button>
          </div>
          {/* Secondary controls: visible on hover/focus (always on touch screens) */}
          <div className="flex items-center gap-0.5 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
            <button onPointerDown={(e) => controls.start(e)} className="hidden cursor-grab touch-none p-1 text-muted hover:text-night active:cursor-grabbing sm:block" aria-label={b.drag}>
              <GripVertical className="size-4" aria-hidden />
            </button>
            <button className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-night disabled:opacity-20 sm:size-7" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`${b.moveUp} – ${name}`}>
              <ArrowUp className="size-4 sm:size-3.5" aria-hidden />
            </button>
            <button className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-night disabled:opacity-20 sm:size-7" disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`${b.moveDown} – ${name}`}>
              <ArrowDown className="size-4 sm:size-3.5" aria-hidden />
            </button>
            <button className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-signal sm:size-7" onClick={onRemove} aria-label={`${b.remove} – ${name}`}>
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </Reorder.Item>
  );
}
