"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Moon, Pencil, TrainFront, TriangleAlert } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { getLeg, meanMinutes } from "@/features/rail/engine";
import { tripActions } from "@/features/trips/store";
import type { TrainDetail, Trip } from "@/features/trips/schema";
import { Button } from "@/components/ui/button";
import { railLinks } from "@/features/links/external";
import { StatusTag } from "@/components/ui/status-tag";
import { cn } from "@/lib/utils";
import { useHours } from "./route-insights";

/**
 * A travel day between two places, styled as a ticket stub.
 * Shows the typical (estimated) connection, or the user's own confirmed details if they added them.
 */
export function TravelCard({ trip, from, to, date, part }: { trip: Trip; from: string; to: string; date: string; part?: "outbound" | "between" | "return" }) {
  const { t, locale } = useI18n();
  const e = t.engine;
  const tr = t.train;
  const hours = useHours();
  const [editing, setEditing] = useState(false);
  const [links, setLinks] = useState(false);
  const leg = getLeg(from, to);
  const detail = trip.trainDetails.find((d) => d.fromId === from && d.toId === to);
  const long = meanMinutes(leg) > 360 && !leg.night;
  const via = leg.through.map((id) => dName(destinationById[id], locale));
  const viaText = via.length ? via.join(", ") : leg.viaNotes.join(", ");

  return (
    <div className="relative py-2 pl-9">
      <div className={cn("relative rounded-md border bg-paper px-4 py-3.5", detail ? "border-sage/60" : "border-line")}>
        {/* ticket notches */}
        <span className="absolute -left-[7px] top-1/2 size-3.5 -translate-y-1/2 rounded-full border border-line bg-bg" aria-hidden />
        <div className="flex items-center justify-between gap-3 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5 capitalize">
            <TrainFront className="size-3.5" aria-hidden />
            {formatDate(detail?.date ?? date, locale, { weekday: "short", day: "numeric", month: "short" })}
            {part && part !== "between" && <span className="ml-1 rounded-full border border-sand/50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-sand">{t.journey.parts[part]}</span>}
          </span>
          <StatusTag status={detail ? "user" : leg.status} />
        </div>

        {/* from — duration — to */}
        <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="min-w-0">
            <p className="truncate font-medium text-night">{dName(destinationById[from], locale)}</p>
            {detail?.departs && <p className="font-mono text-sm text-ink">{detail.departs}</p>}
          </div>
          <div className="flex flex-col items-center">
            <span className={cn("whitespace-nowrap text-xs font-medium", long ? "text-signal" : "text-ink")}>
              {leg.night && <Moon className="mr-1 inline size-3" aria-hidden />}
              {hours(leg.minutes[0], leg.minutes[1])}
            </span>
            <span className="relative my-1 h-px w-16 bg-deep/40 sm:w-24">
              <span className="absolute -top-[3px] left-0 size-[7px] rounded-full bg-night" />
              <span className="absolute -top-[3px] right-0 size-[7px] rounded-full bg-night" />
            </span>
            <span className="whitespace-nowrap text-[11px] text-muted">{leg.transfers === 0 ? e.direct : e.changes(leg.transfers)}</span>
          </div>
          <div className="min-w-0 text-right">
            <p className="truncate font-medium text-night">{dName(destinationById[to], locale)}</p>
            {detail?.arrives && <p className="font-mono text-sm text-ink">{detail.arrives}</p>}
          </div>
        </div>

        {/* details */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
          {leg.kind === "rough" ? (
            <span className="inline-flex items-center gap-1 text-signal"><TriangleAlert className="size-3.5" aria-hidden /> {e.rough}</span>
          ) : (
            <>
              {viaText && <span className="rounded-full bg-bg px-2 py-1 text-ink/80">{e.via(viaText)}</span>}
              {!detail && leg.reservation !== "no" && (
                <span className="rounded-full bg-sand/25 px-2 py-1 text-sand">{leg.reservation === "required" ? e.reservation : e.reservationRec}</span>
              )}
              {leg.night && <span className="rounded-full border border-sand/50 px-2 py-1 text-sand">{e.night}</span>}
              {long && <span className="rounded-full border border-signal/40 px-2 py-1 text-signal">{e.longDay}</span>}
            </>
          )}
          {detail && (detail.operator || detail.trainNumber) && (
            <span className="rounded-full bg-mint px-2 py-1 text-forest">{[detail.operator, detail.trainNumber].filter(Boolean).join(" ")}</span>
          )}
          {detail?.reservation && <span className="rounded-full bg-mint px-2 py-1 text-forest">{tr.reservation}: {tr.res[detail.reservation]}</span>}
          {detail?.bookingRef && <span className="rounded-full bg-bg px-2 py-1 font-mono text-ink">{detail.bookingRef}</span>}
        </div>

        {detail && detail.date !== date && (
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-sm bg-signal/10 px-2.5 py-2 text-xs text-signal" role="status">
            <TriangleAlert className="size-3.5" aria-hidden />
            {tr.dateMismatch(formatDate(detail.date, locale, { day: "numeric", month: "short" }), formatDate(date, locale, { day: "numeric", month: "short" }))}
            <button onClick={() => tripActions.saveTrainDetail(trip.id, { ...detail, date })} className="font-medium text-night underline decoration-signal underline-offset-4">{tr.useDate}</button>
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-2.5 text-xs">
          <button onClick={() => setLinks((v) => !v)} aria-expanded={links} className="text-muted hover:text-night">{t.itinerary.rail} {links ? "▴" : "▾"}</button>
          <button onClick={() => setEditing((v) => !v)} aria-expanded={editing} className="ml-auto inline-flex items-center gap-1 text-muted hover:text-night">
            <Pencil className="size-3" aria-hidden /> {detail ? tr.edit : tr.add}
          </button>
          {links && (
            <p className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 pt-1">
              {railLinks(destinationById[from]?.cc ?? "", destinationById[to]?.cc ?? "").map((l) => (
                <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="text-night underline decoration-line underline-offset-4 hover:decoration-signal">{l.label} ↗</a>
              ))}
              <span className="text-muted">{t.itinerary.railNote}</span>
            </p>
          )}
        </div>

        <AnimatePresence initial={false}>
          {editing && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <TrainForm
                initial={detail ?? { fromId: from, toId: to, date, departs: "", arrives: "", operator: "", trainNumber: "", reservation: "", bookingRef: "" }}
                onCancel={() => setEditing(false)}
                onSave={(d) => {
                  tripActions.saveTrainDetail(trip.id, d);
                  setEditing(false);
                }}
                onRemove={detail ? () => { tripActions.removeTrainDetail(trip.id, detail.id); setEditing(false); } : undefined}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const field = "mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-2 text-sm text-night outline-none focus:border-night";

function TrainForm({ initial, onSave, onCancel, onRemove }: {
  initial: Omit<TrainDetail, "id"> & { id?: string }; onSave: (d: Omit<TrainDetail, "id"> & { id?: string }) => void; onCancel: () => void; onRemove?: () => void;
}) {
  const { t } = useI18n();
  const tr = t.train;
  const [v, setV] = useState(initial);
  const set = (k: keyof TrainDetail, val: string) => setV((p) => ({ ...p, [k]: val }));
  return (
    <form
      className="mt-4 border-t border-line pt-4"
      onSubmit={(ev) => {
        ev.preventDefault();
        onSave(v);
      }}
    >
      <p className="mb-3 text-xs text-muted">{tr.hint}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <label className="text-xs text-muted">{t.budget.date}<input type="date" className={field} value={v.date} onChange={(e) => set("date", e.target.value)} required /></label>
        <label className="text-xs text-muted">{tr.departs}<input type="time" className={field} value={v.departs} onChange={(e) => set("departs", e.target.value)} /></label>
        <label className="text-xs text-muted">{tr.arrives}<input type="time" className={field} value={v.arrives} onChange={(e) => set("arrives", e.target.value)} /></label>
        <label className="text-xs text-muted">{tr.operator}<input className={field} maxLength={60} value={v.operator} onChange={(e) => set("operator", e.target.value)} /></label>
        <label className="text-xs text-muted">{tr.number}<input className={field} maxLength={30} value={v.trainNumber} onChange={(e) => set("trainNumber", e.target.value)} /></label>
        <label className="text-xs text-muted">{tr.reservation}
          <select className={field} value={v.reservation} onChange={(e) => set("reservation", e.target.value)}>
            {(["", "booked", "not_needed", "todo"] as const).map((r) => <option key={r} value={r}>{tr.res[r]}</option>)}
          </select>
        </label>
        <label className="col-span-2 text-xs text-muted sm:col-span-3">{tr.bookingRef}<input className={field} maxLength={60} value={v.bookingRef} onChange={(e) => set("bookingRef", e.target.value)} /></label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" variant="primary">{tr.save}</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>{tr.cancel}</Button>
        {onRemove && <button type="button" onClick={onRemove} className="ml-auto text-xs text-muted hover:text-signal">{tr.remove}</button>}
      </div>
    </form>
  );
}
