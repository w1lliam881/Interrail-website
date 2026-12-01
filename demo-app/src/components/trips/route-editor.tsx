"use client";

import { useState } from "react";
import { AnimatePresence, Reorder, useDragControls } from "framer-motion";
import { ArrowDown, ArrowDownUp, ArrowUp, GripVertical, Minus, Plus, X } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { tripActions } from "@/features/trips/store";
import { tripEndDate, type RoutePoint } from "@/features/trips/route";
import type { Stop, Trip } from "@/features/trips/schema";
import { validateRoute } from "@/features/route/candidates";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DestinationPickerSheet } from "./destination-picker";
import { ImprovePanel, LegInfo } from "./route-insights";

/**
 * The route: origin, then stops in order. Add (search or browse), remove, drag & drop or arrow reorder,
 * nights ±. Dates follow automatically; plans move with their city (rule in features/trips/dates).
 * `order` is lifted to the workspace so the map follows a drag before it is committed.
 */
export function RouteEditor({
  trip, order, setOrder, route, selected, onSelect, rowRef,
}: {
  trip: Trip;
  order: Stop[];
  setOrder: (s: Stop[]) => void;
  route: RoutePoint[];
  selected: number | null;
  onSelect: (i: number | null) => void;
  rowRef: (i: number, el: HTMLElement | null) => void;
}) {
  const { t, locale } = useI18n();
  const j = t.journey;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [improveOpen, setImproveOpen] = useState(false);
  const [announce, setAnnounce] = useState("");
  const inRoute = new Set(order.map((s) => s.destinationId));
  const end = tripEndDate({ ...trip, stops: order });
  const issues = validateRoute(trip.originId, order, trip.startDate);

  const applyOrder = (next: Stop[]) => {
    const before = trip.stops;
    setOrder(next);
    tripActions.reorderStops(trip.id, next);
    toast(t.engine.applied, { actionLabel: j.undo, action: () => tripActions.reorderStops(trip.id, before) });
  };
  const removeStop = (s: Stop) => {
    const before = { stops: trip.stops, activities: trip.activities, stays: trip.stays };
    tripActions.removeStop(trip.id, s.id);
    onSelect(null);
    toast(j.removed(dName(destinationById[s.destinationId], locale)), { actionLabel: j.undo, action: () => tripActions.update(trip.id, before) });
  };
  const move = (i: number, dir: -1 | 1) => {
    const k = i + dir;
    if (k < 0 || k >= order.length) return;
    const next = [...order];
    [next[i], next[k]] = [next[k], next[i]];
    setOrder(next);
    tripActions.reorderStops(trip.id, next);
    setAnnounce(j.moved(dName(destinationById[next[k].destinationId], locale), k + 1));
    if (selected === i + 1) onSelect(k + 1);
  };

  return (
    <section aria-label={j.modeRoute}>
      {issues.length > 0 && (
        <ul className="mb-5 space-y-1 rounded-md border border-sand/50 bg-sand/10 p-3 text-sm text-ink" role="status">
          {issues.map((x) => <li key={x}>{t.checks[x]}</li>)}
        </ul>
      )}
      {order.length >= 2 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-xs text-xs text-muted">{t.engine.legend}</p>
          <button onClick={() => setImproveOpen(true)} className="inline-flex items-center gap-1.5 rounded-full border border-night/20 px-3.5 py-1.5 text-sm font-medium text-night transition-colors hover:border-night">
            <ArrowDownUp className="size-3.5 text-signal" aria-hidden /> {t.engine.improve}
          </button>
        </div>
      )}
      {route[0] && (
        <div ref={(el) => rowRef(0, el)} className="relative">
          <span className="absolute bottom-0 left-[8px] top-1/2 w-0.5 bg-line" aria-hidden />
          <button onClick={() => onSelect(0)} className={cn("relative flex w-full items-center gap-4 rounded-sm py-3 pl-1 text-left transition-colors", selected === 0 && "bg-paper")}>
            <span className="relative z-10 size-3.5 shrink-0 rounded-full border-[3px] border-night bg-deep" aria-hidden />
            <span>
              <span className="block text-ink">{j.departFrom(dName(route[0].destination, locale))}</span>
              <span className="block text-sm capitalize text-muted">{formatDate(trip.startDate, locale, { weekday: "long", day: "numeric", month: "long" })}</span>
            </span>
          </button>
        </div>
      )}
      {order.length === 0 && <p className="py-6 pl-10 text-ink/70">{t.app.builder.empty}</p>}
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
              onSelect={() => onSelect(i + 1)}
              refCb={(el) => rowRef(i + 1, el)}
              onDragEnd={() => tripActions.reorderStops(trip.id, order)}
              onMove={(dir) => move(i, dir)}
              onRemove={() => removeStop(s)}
              tripId={trip.id}
              prevId={i === 0 ? trip.originId : order[i - 1].destinationId}
            />
          ))}
        </AnimatePresence>
      </Reorder.Group>
      {order.length > 0 && (
        <div className="relative flex items-center gap-4 pb-2 pl-1 pt-4">
          <span className="relative z-10 size-3.5 shrink-0 rounded-full bg-rail" aria-hidden />
          <p className="text-sm text-muted">{j.ends} · <span className="capitalize text-ink">{formatDate(end, locale, { weekday: "long", day: "numeric", month: "long" })}</span></p>
        </div>
      )}
      <Button variant="signal" className="mt-5 w-full sm:w-auto" onClick={() => setPickerOpen(true)}>
        <Plus className="size-4" aria-hidden /> {t.app.builder.add}
      </Button>

      <ImprovePanel open={improveOpen} onClose={() => setImproveOpen(false)} origin={trip.originId} stops={order} onApply={applyOrder} />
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
    </section>
  );
}

function StopRow({
  stop, index, count, point, selected, onSelect, refCb, onDragEnd, onMove, onRemove, tripId, prevId,
}: {
  stop: Stop; index: number; count: number; point?: RoutePoint; selected: boolean; onSelect: () => void;
  refCb: (el: HTMLElement | null) => void; onDragEnd: () => void; onMove: (dir: -1 | 1) => void; onRemove: () => void; tripId: string; prevId: string;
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
      data-stop={stop.destinationId}
    >
      <span className="absolute bottom-0 left-[8px] top-0 w-0.5 bg-line" aria-hidden />
      <LegInfo from={prevId} to={stop.destinationId} />
      <div className={cn("relative grid grid-cols-[18px_1fr] items-center gap-x-3 gap-y-2 rounded-md py-2.5 pl-1 pr-1 transition-colors sm:flex sm:gap-4", selected ? "bg-paper shadow-soft" : "hover:bg-paper/60")}>
        <span className={cn("relative z-10 grid size-[18px] shrink-0 place-items-center rounded-full text-[10px] font-semibold transition-colors", selected ? "bg-rail text-white" : "bg-night text-deep")} aria-hidden>
          {index + 1}
        </span>
        <button onClick={onSelect} aria-pressed={selected} className="flex min-w-0 flex-1 items-center gap-3 text-left sm:gap-4">
          <Photo id={d.id} alt="" className="size-12 shrink-0 sm:size-14 [&>div]:rounded-sm" sizes="56px" />
          <span className="min-w-0">
            <span className="block font-serif text-xl leading-tight text-night [overflow-wrap:break-word] sm:text-2xl">{name}</span>
            <span className="block text-sm text-muted">{dates}</span>
          </span>
        </button>
        <div className="col-start-2 flex items-center justify-between gap-2 sm:contents">
          <div className="flex items-center rounded-full border border-line bg-paper" role="group" aria-label={t.story.nights(stop.nights)}>
            <button className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-night disabled:opacity-30 sm:size-8" disabled={stop.nights <= 0} onClick={() => tripActions.updateStop(tripId, stop.id, { nights: stop.nights - 1 })} aria-label={`${b.nightsLess} – ${name}`}>
              <Minus className="size-3.5" aria-hidden />
            </button>
            <span className="w-[4.5rem] whitespace-nowrap text-center text-sm tabular-nums text-ink" aria-live="polite" data-nights>{t.story.nights(stop.nights)}</span>
            <button className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-night disabled:opacity-30 sm:size-8" disabled={stop.nights >= 30} onClick={() => tripActions.updateStop(tripId, stop.id, { nights: stop.nights + 1 })} aria-label={`${b.nightsMore} – ${name}`}>
              <Plus className="size-3.5" aria-hidden />
            </button>
          </div>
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
