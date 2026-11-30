"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { ArrowDown, ArrowLeft, ArrowUp, GripVertical, Minus, Plus, Settings2, Trash2, X } from "lucide-react";
import { formatCurrency, formatDate, useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { dCountry, dName } from "@/features/destinations/util";
import { tripActions, useTrip } from "@/features/trips/store";
import { buildRoute, haversineKm, routeDistanceKm, tripEndDate } from "@/features/trips/route";
import type { Stop, Trip } from "@/features/trips/schema";
import { Photo } from "@/components/ui/photo";
import { Button } from "@/components/ui/button";
import { DestinationPickerSheet } from "./destination-picker";
import { TripForm } from "./trip-form";
import { SampleBadge } from "./sample-badge";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false });

export function TripBuilder({ id }: { id: string }) {
  const trip = useTrip(id);
  const { t } = useI18n();
  if (trip === undefined) return <div className="h-[60vh]" aria-busy="true" />;
  if (trip === null)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="text-ink/80">{t.app.builder.notFound}</p>
        <Link href="/app/trips" className="mt-6 inline-block underline decoration-signal underline-offset-4">{t.app.builder.back}</Link>
      </div>
    );
  return <Builder trip={trip} />;
}

function Builder({ trip }: { trip: Trip }) {
  const { t, locale } = useI18n();
  const b = t.app.builder;
  const router = useRouter();
  const [order, setOrder] = useState<Stop[]>(trip.stops);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [focus, setFocus] = useState<number | null>(null);

  useEffect(() => setOrder(trip.stops), [trip.stops]);

  const route = useMemo(() => buildRoute({ ...trip, stops: order }), [trip, order]);
  const points = useMemo(() => route.map((p) => ({ lat: p.destination.lat, lon: p.destination.lon, label: dName(p.destination, locale) })), [route, locale]);
  const nights = order.reduce((a, s) => a + s.nights, 0);
  const km = Math.round(routeDistanceKm(route) / 10) * 10;
  const inRoute = useMemo(() => new Set(order.map((s) => s.destinationId)), [order]);
  const origin = destinationById[trip.originId];
  const cover = route[1]?.destination ?? origin;

  const commitOrder = (next: Stop[]) => tripActions.reorderStops(trip.id, next);
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
    commitOrder(next);
  };

  return (
    <div className="mx-auto max-w-7xl lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10 lg:px-8">
      {/* Map */}
      <div className="sticky top-14 z-10 h-[38svh] border-b border-line lg:order-2 lg:top-20 lg:mt-8 lg:h-[calc(100svh-7rem)] lg:border">
        <TripMap locale={locale} points={points} focus={focus} ariaLabel={trip.name} approxLabel={t.story.approx} className="h-full w-full" />
      </div>

      <div className="px-4 pb-10 pt-6 sm:px-8 lg:order-1 lg:px-0 lg:pt-8">
        <Link href="/app/trips" className="meta inline-flex items-center gap-1.5 text-muted hover:text-night">
          <ArrowLeft className="size-3.5" aria-hidden /> {b.back}
        </Link>

        {editing ? (
          <div className="mt-4 rounded-sm bg-paper p-5 shadow-soft">
            <h2 className="meta mb-4 text-muted">{t.app.form.edit}</h2>
            <TripForm
              initial={{ name: trip.name, startDate: trip.startDate, originId: trip.originId, budget: trip.budget, currency: trip.currency, preferences: trip.preferences }}
              submitLabel={t.app.form.save}
              onCancel={() => setEditing(false)}
              onSubmit={(v) => {
                tripActions.update(trip.id, v);
                setEditing(false);
              }}
            />
          </div>
        ) : (
          <header className="relative mt-4 overflow-hidden rounded-sm bg-night text-white">
            {cover && <Photo id={cover.id} alt={dName(cover, locale)} sizes="(max-width: 1024px) 100vw, 50vw" className="absolute inset-0" />}
            <div className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/50 to-night/10" aria-hidden />
            <div className="relative flex min-h-56 flex-col justify-end p-5 sm:min-h-64 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                {trip.isSample && <SampleBadge light className="mb-2" />}
                <h1 className="font-serif text-4xl leading-tight sm:text-5xl">{trip.name}</h1>
              </div>
              <button onClick={() => setEditing(true)} className="mt-1 grid size-10 shrink-0 place-items-center rounded-full border border-white/40 hover:bg-white/10" aria-label={t.app.form.edit}>
                <Settings2 className="size-4" aria-hidden />
              </button>
            </div>
            <p className="meta mt-3 flex flex-wrap gap-x-3 gap-y-1 text-white/70">
              <span className="text-white">{formatDate(trip.startDate, locale, { day: "numeric", month: "short" })} – {formatDate(tripEndDate({ ...trip, stops: order }), locale, { day: "numeric", month: "short", year: "numeric" })}</span>
              <span>{t.app.stats.stops(order.length)}</span>
              <span>{t.app.stats.nights(nights)}</span>
              {km > 0 && <span>{t.app.stats.km(km)}</span>}
              {trip.budget > 0 && <span>{formatCurrency(trip.budget, trip.currency, locale)}</span>}
            </p>
            </div>
          </header>
        )}

        <section className="mt-10" aria-labelledby="route-h">
          <div className="flex items-end justify-between">
            <h2 id="route-h" className="meta text-signal">{b.route}</h2>
          </div>

          {/* Origin */}
          {origin && (
            <div className="mt-4 flex items-center gap-4 border-b border-line pb-4">
              <span className="size-4 shrink-0 rounded-full border-[3px] border-night bg-paper" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="font-serif text-xl text-night">{dName(origin, locale)}</p>
                <p className="meta text-muted">{b.origin} · {formatDate(trip.startDate, locale, { weekday: "short", day: "numeric", month: "short" })}</p>
              </div>
            </div>
          )}

          {order.length === 0 && <p className="py-8 text-ink/70">{b.empty}</p>}

          <Reorder.Group axis="y" values={order} onReorder={setOrder} className="relative">
            {order.map((s, i) => (
              <StopRow
                key={s.id}
                stop={s}
                index={i}
                count={order.length}
                arrival={route[i + 1]?.arrival}
                kmFromPrev={route[i] && route[i + 1] ? Math.round(haversineKm(route[i].destination, route[i + 1].destination) / 10) * 10 : 0}
                onDragEnd={() => commitOrder(order)}
                onMove={(dir) => move(i, dir)}
                onFocus={() => setFocus(i + 1)}
                tripId={trip.id}
              />
            ))}
          </Reorder.Group>

          {order.length > 0 && (
            <div className="flex items-center gap-4 py-4">
              <span className="size-4 shrink-0 rounded-full bg-signal" aria-hidden />
              <p className="meta text-muted">{b.ends} · <span className="text-ink">{formatDate(tripEndDate({ ...trip, stops: order }), locale, { weekday: "short", day: "numeric", month: "short" })}</span></p>
            </div>
          )}

          <Button variant="signal" size="lg" className="mt-4 w-full sm:w-auto" onClick={() => setPickerOpen(true)}>
            <Plus className="size-4" aria-hidden /> {b.add}
          </Button>
          <p className="mt-6 border-l-2 border-line pl-3 text-sm text-muted">{b.trainNote}</p>
          {trip.isSample && <p className="mt-3 border-l-2 border-sand pl-3 text-sm text-muted">{t.sampleNote}</p>}
        </section>

        <div className="mt-14 border-t border-line pt-6">
          <button
            onClick={() => {
              if (window.confirm(b.confirmDelete)) {
                tripActions.remove(trip.id);
                router.push("/app/trips");
              }
            }}
            className="inline-flex items-center gap-2 text-sm text-muted hover:text-signal"
          >
            <Trash2 className="size-4" aria-hidden /> {b.deleteTrip}
          </button>
        </div>
      </div>

      <DestinationPickerSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        inRoute={inRoute}
        onAdd={(destId) => tripActions.addStop(trip.id, destId)}
      />
    </div>
  );
}

function StopRow({
  stop, index, count, arrival, kmFromPrev, onDragEnd, onMove, onFocus, tripId,
}: {
  stop: Stop; index: number; count: number; arrival?: string; kmFromPrev: number;
  onDragEnd: () => void; onMove: (dir: -1 | 1) => void; onFocus: () => void; tripId: string;
}) {
  const { t, locale } = useI18n();
  const b = t.app.builder;
  const controls = useDragControls();
  const d = destinationById[stop.destinationId];
  if (!d) return null;
  const name = dName(d, locale);

  return (
    <Reorder.Item value={stop} dragListener={false} dragControls={controls} onDragEnd={onDragEnd} className="relative bg-bg" as="li">
      <p className="meta ml-[7px] border-l-2 border-night py-2 pl-6 text-muted">{b.segment(kmFromPrev)}</p>
      <div className="group flex items-center gap-3 border-b border-line pb-4 sm:gap-4">
        <button
          onPointerDown={(e) => controls.start(e)}
          className="-ml-1 hidden cursor-grab touch-none text-muted hover:text-night active:cursor-grabbing sm:block"
          aria-label={b.drag}
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
        <button onClick={onFocus} className="flex min-w-0 flex-1 items-center gap-3 text-left sm:gap-4">
          <span className="meta grid size-6 shrink-0 place-items-center rounded-full bg-night text-white">{index + 1}</span>
          <Photo id={d.id} alt="" className="hidden size-14 shrink-0 sm:block [&>div]:rounded-sm" sizes="56px" />
          <span className="min-w-0">
            <span className="block truncate font-serif text-xl text-night">{name}</span>
            <span className="meta block text-muted">
              {dCountry(d, locale)}{arrival && ` · ${formatDate(arrival, locale, { day: "numeric", month: "short" })}`}
            </span>
          </span>
        </button>
        <div className="flex items-center rounded-full border border-line" role="group" aria-label={t.story.nights(stop.nights)}>
          <button className="grid size-8 place-items-center text-muted hover:text-night disabled:opacity-30" disabled={stop.nights <= 0} onClick={() => tripActions.updateStop(tripId, stop.id, { nights: stop.nights - 1 })} aria-label={`${b.nightsLess} – ${name}`}>
            <Minus className="size-3.5" aria-hidden />
          </button>
          <span className="meta w-[4.5rem] whitespace-nowrap text-center text-ink" aria-live="polite">{t.story.nights(stop.nights)}</span>
          <button className="grid size-8 place-items-center text-muted hover:text-night disabled:opacity-30" disabled={stop.nights >= 30} onClick={() => tripActions.updateStop(tripId, stop.id, { nights: stop.nights + 1 })} aria-label={`${b.nightsMore} – ${name}`}>
            <Plus className="size-3.5" aria-hidden />
          </button>
        </div>
        <div className="flex flex-col">
          <button className="text-muted hover:text-night disabled:opacity-20" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`${b.moveUp} – ${name}`}>
            <ArrowUp className="size-4" aria-hidden />
          </button>
          <button className="text-muted hover:text-night disabled:opacity-20" disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`${b.moveDown} – ${name}`}>
            <ArrowDown className="size-4" aria-hidden />
          </button>
        </div>
        <button
          className="text-muted hover:text-signal"
          onClick={() => window.confirm(b.confirmRemoveStop(name)) && tripActions.removeStop(tripId, stop.id)}
          aria-label={`${b.remove} – ${name}`}
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
    </Reorder.Item>
  );
}
