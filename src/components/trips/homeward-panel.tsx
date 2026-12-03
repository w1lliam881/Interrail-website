"use client";

import { useMemo, useState } from "react";
import { House, Minus, Plus, Settings2, TrainFront, TriangleAlert, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { getLeg } from "@/features/route/rail-provider";
import { neighbours } from "@/features/rail/network";
import { haversineKm } from "@/features/route/distance";
import { tripHomeward, type HomeOption, type HomewardKind } from "@/features/trips/homeward";
import { tripActions } from "@/features/trips/store";
import type { Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { StatusTag } from "@/components/ui/status-tag";
import { cn } from "@/lib/utils";
import { useHours } from "./route-insights";

/**
 * The journey home as its own part of the trip: options (fastest / balanced / split) from the rail network,
 * the user's limits, and their own stops. Everything writes to the same trip data the rest of the app reads.
 */
export function HomewardPanel({ trip, compact, onEdit, className }: { trip: Trip; compact?: boolean; onEdit?: () => void; className?: string }) {
  const { t, locale } = useI18n();
  const w = t.homeward;
  const hours = useHours();
  const hw = useMemo(() => tripHomeward(trip), [trip]);
  const [settings, setSettings] = useState(false);
  if (!hw) return null;
  const { plan, home, from, current } = hw;
  const h = trip.planning.homeward;
  const name = (id: string) => dName(destinationById[id], locale);
  const active: HomewardKind | "custom" = h.choice === "custom" ? "custom" : h.choice === "auto" ? plan.recommended ?? [...plan.options].sort((x, y) => x.longest - y.longest)[0].kind : h.choice;
  const choose = (k: HomewardKind) => {
    const before = trip;
    tripActions.setHomeward(trip.id, { choice: k });
    toast(w.applied(w.kinds[k]), { actionLabel: t.journey.undo, action: () => tripActions.update(trip.id, { stops: before.stops, planning: before.planning }) });
  };
  const set = (patch: Partial<Trip["planning"]["homeward"]>) => tripActions.setHomeward(trip.id, { ...patch, ...(h.choice === "custom" ? {} : { choice: "auto" }) });

  return (
    <section className={cn("rounded-[22px] bg-paper p-5 shadow-soft sm:p-6", className)} aria-labelledby={compact ? "hw-c" : "hw-f"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={compact ? "hw-c" : "hw-f"} className="flex items-center gap-2 font-serif text-xl text-night"><House className="size-5 text-leaf" aria-hidden /> {compact ? w.suggestions : w.title}</h2>
          <p className="mt-1 text-sm text-muted">{w.route(name(from), name(trip.originId))}</p>
        </div>
        {!compact && <StatusTag status={plan.reliable ? "indicative" : "estimated"} />}
      </div>

      {!plan.reliable && <p className="mt-3 rounded-2xl bg-surface p-3 text-sm text-ink">{w.unreliable}</p>}
      {plan.recommended === null && (
        <div className="mt-4 rounded-2xl border border-terracotta/60 bg-surface p-4" role="status">
          <p className="flex gap-2 text-sm text-night"><TriangleAlert className="mt-0.5 size-4 shrink-0 text-signal" aria-hidden />{w.noGood(h.maxHours)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(!h.multiDay || !h.stopovers) && <Fix onClick={() => set({ multiDay: true, stopovers: true })}>{w.fixSplit}</Fix>}
            {Math.ceil(plan.bestLongest / 60) > h.maxHours && Math.ceil(plan.bestLongest / 60) <= 30 && h.multiDay && h.stopovers && (
              <Fix onClick={() => set({ maxHours: Math.ceil(plan.bestLongest / 60) })}>{w.fixRaise(Math.ceil(plan.bestLongest / 60))}</Fix>
            )}
            {!h.multiDay && Math.ceil(plan.options[0].longest / 60) <= 30 && <Fix onClick={() => set({ maxHours: Math.ceil(plan.options[0].longest / 60) })}>{w.fixRaise(Math.ceil(plan.options[0].longest / 60))}</Fix>}
            <Fix onClick={() => tripActions.update(trip.id, { planning: { ...trip.planning, roundTrip: false } })}>{w.fixOneWay}</Fix>
          </div>
        </div>
      )}

      <div className="mt-4 space-y-2.5" role="radiogroup" aria-label={w.suggestions}>
        {plan.options.map((o) => (
          <OptionCard key={o.kind} o={o} on={active === o.kind} recommended={plan.recommended === o.kind} onChoose={() => choose(o.kind)} />
        ))}
      </div>

      {active === "custom" && (
        <p className={cn("mt-3 rounded-2xl bg-mint/70 px-4 py-3 text-sm text-night", current.overMax && "text-signal")}>
          <span className="font-medium">{w.yourOwn}:</span> {w.facts(hours(current.minutes[0], current.minutes[1]), current.transfers, current.travelDays, current.overnights)}
          {current.overMax && <span className="block">{w.overMax(h.maxHours)}</span>}
        </p>
      )}

      {compact ? (
        onEdit && <button onClick={onEdit} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-medium text-ivory hover:bg-forest-dark">{w.edit}</button>
      ) : (
        <>
          <Stops />
          <div className="mt-5 border-t border-line pt-4">
            <button onClick={() => setSettings((v) => !v)} aria-expanded={settings} className="inline-flex items-center gap-2 text-sm font-medium text-night">
              <Settings2 className="size-4 text-leaf" aria-hidden /> {w.settings}
            </button>
            {settings && (
              <div className="mt-4 grid gap-4">
                <label className="text-sm text-muted">{w.maxHours}
                  <select value={h.maxHours} onChange={(e) => set({ maxHours: Number(e.target.value) })} className="mt-1.5 block w-40 rounded-full border border-line bg-surface px-4 py-2 text-night">
                    {[4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 20, 24].map((x) => <option key={x} value={x}>{w.hoursValue(x)}</option>)}
                  </select>
                </label>
                <Toggle on={h.stopovers} onChange={(v) => set({ stopovers: v, ...(v ? {} : { multiDay: false }) })}>{w.stopovers}</Toggle>
                <Toggle on={h.multiDay} disabled={!h.stopovers} onChange={(v) => set({ multiDay: v })}>{w.multiDay}</Toggle>
              </div>
            )}
          </div>
          <p className="mt-4 text-xs text-muted">{w.indicative}</p>
        </>
      )}
    </section>
  );

  function OptionCard({ o, on, recommended, onChoose }: { o: HomeOption; on: boolean; recommended: boolean; onChoose: () => void }) {
    const via = o.stops.map((s) => name(s.destinationId)).join(", ");
    return (
      <div>
        <button role="radio" aria-checked={on} onClick={onChoose}
          className={cn("flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors", on ? "border-forest bg-surface shadow-soft" : "border-line hover:border-forest/60")}>
          <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2", on ? "border-forest" : "border-line")} aria-hidden>{on && <span className="size-2.5 rounded-full bg-forest" />}</span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-night">
              {w.kinds[o.kind]}
              {recommended && <span className="rounded-full bg-mint px-2 py-0.5 text-[11px] font-medium text-leaf">{w.recommended}</span>}
              {o.overMax && <span className="rounded-full border border-terracotta/70 px-2 py-0.5 text-[11px] font-medium text-signal">{w.overMax(h.maxHours)}</span>}
              {o.estimated && <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">{w.estimated}</span>}
            </span>
            <span className="mt-0.5 block text-xs text-muted">{w.facts(hours(o.minutes[0], o.minutes[1]), o.transfers, o.travelDays, o.overnights)}</span>
            {via && <span className="mt-0.5 block text-xs text-ink">{w.via(via)}</span>}
          </span>
        </button>
      </div>
    );
  }

  function Stops() {
    const [pick, setPick] = useState("");
    const used = new Set([from, trip.originId, ...home.map((s) => s.destinationId)]);
    const path = getLeg(from, trip.originId).through;
    const candidates = [...new Set([...path, ...neighbours(from).map((n) => n.id), ...home.flatMap((s) => neighbours(s.destinationId).map((n) => n.id))])]
      .filter((id) => !used.has(id) && destinationById[id])
      .sort((a, b) => name(a).localeCompare(name(b), locale));
    const fromD = destinationById[from];
    const add = () => {
      if (!pick) return;
      const d = haversineKm(fromD, destinationById[pick]);
      const at = home.filter((s) => haversineKm(fromD, destinationById[s.destinationId]) < d).length;
      tripActions.addHomewardStop(trip.id, pick, 1, at);
      setPick("");
    };
    return (
      <div className="mt-5">
        <h3 className="text-sm font-medium text-night">{w.stops}</h3>
        {home.length === 0 ? <p className="mt-2 text-sm text-muted">{w.noStops}</p> : (
          <ol className="mt-2 space-y-2">
            {home.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface px-3.5 py-2.5">
                <TrainFront className="size-4 text-olive" aria-hidden />
                <span className="min-w-0 flex-1 text-sm text-night">{name(s.destinationId)}</span>
                <span className="inline-flex items-center rounded-full border border-line bg-paper">
                  <button onClick={() => tripActions.updateStop(trip.id, s.id, { nights: Math.max(0, s.nights - 1) })} disabled={s.nights === 0} className="grid size-8 place-items-center rounded-full text-ink disabled:opacity-40" aria-label={`− ${name(s.destinationId)}`}><Minus className="size-3.5" aria-hidden /></button>
                  <span className="min-w-[5.5rem] text-center text-xs text-night">{w.nightsLabel(s.nights)}</span>
                  <button onClick={() => tripActions.updateStop(trip.id, s.id, { nights: Math.min(5, s.nights + 1) })} className="grid size-8 place-items-center rounded-full text-ink" aria-label={`+ ${name(s.destinationId)}`}><Plus className="size-3.5" aria-hidden /></button>
                </span>
                <button onClick={() => tripActions.removeStop(trip.id, s.id)} aria-label={w.removeStop(name(s.destinationId))} className="grid size-8 place-items-center rounded-full text-muted hover:bg-paper hover:text-signal"><X className="size-4" aria-hidden /></button>
              </li>
            ))}
          </ol>
        )}
        {h.stopovers && candidates.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="hw-add">{w.addStop}</label>
            <select id="hw-add" value={pick} onChange={(e) => setPick(e.target.value)} className="min-w-0 flex-1 rounded-full border border-line bg-surface px-4 py-2 text-sm text-night">
              <option value="">{w.pickStop}</option>
              {candidates.map((id) => <option key={id} value={id}>{name(id)}</option>)}
            </select>
            <button onClick={add} disabled={!pick} className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-sm font-medium text-ivory hover:bg-forest-dark disabled:opacity-40"><Plus className="size-4" aria-hidden /> {w.addStop}</button>
          </div>
        )}
      </div>
    );
  }
}

function Fix({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className="rounded-full border border-forest/60 bg-paper px-3.5 py-1.5 text-sm text-night hover:border-forest">{children}</button>;
}

function Toggle({ on, onChange, disabled, children }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-center justify-between gap-4 text-sm text-night", disabled && "cursor-not-allowed opacity-50")}>
      {children}
      <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)}
        className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-forest" : "bg-line")}>
        <span className={cn("absolute left-0.5 top-0.5 size-5 rounded-full bg-ivory shadow transition-transform", on ? "translate-x-5" : "translate-x-0")} />
      </button>
    </label>
  );
}
