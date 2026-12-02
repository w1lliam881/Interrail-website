"use client";

import { useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Moon, TrainFront, TriangleAlert, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { getLeg, meanMinutes, proposals, type Leg, type Proposal, type RouteMetrics } from "@/features/rail/engine";
import type { Stop } from "@/features/trips/schema";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** "≈ 4–4½ h": rounded to half hours so we never suggest timetable precision. */
export function useHours() {
  const { t, locale } = useI18n();
  const half = (m: number) => Math.max(0.5, Math.round(m / 30) / 2);
  const fmt = (x: number) => {
    const whole = Math.floor(x);
    const frac = x - whole ? "½" : "";
    return whole === 0 ? frac : `${whole.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB")}${frac}`;
  };
  return (lo: number, hi: number) => {
    const a = half(lo), b = half(hi);
    return `≈ ${t.engine.hours(a === b ? fmt(a) : `${fmt(a)}–${fmt(b)}`)}`;
  };
}

/** One travel leg between two stops, shown on the route line. */
export function LegInfo({ from, to }: { from: string; to: string }) {
  const { t, locale } = useI18n();
  const e = t.engine;
  const hours = useHours();
  const leg = getLeg(from, to);
  const long = meanMinutes(leg) > 360 && !leg.night;
  const via = leg.through.map((id) => dName(destinationById[id], locale));
  const bits = [
    leg.transfers === 0 ? e.direct : e.changes(leg.transfers),
    via.length ? e.via(via.join(", ")) : leg.viaNotes.length ? e.via(leg.viaNotes.join(", ")) : null,
    leg.reservation === "required" ? e.reservation : leg.reservation === "recommended" ? e.reservationRec : null,
  ].filter(Boolean);

  return (
    <div className="relative flex gap-4 py-1.5 pl-1">
      <span className="w-3.5 shrink-0" aria-hidden />
      <p className={cn("flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm", leg.kind === "rough" ? "text-signal" : "text-muted")}>
        {leg.kind === "rough" ? <TriangleAlert className="size-3.5" aria-hidden /> : <TrainFront className="size-3.5" aria-hidden />}
        <span className={cn("font-medium", long ? "text-signal" : "text-ink")}>{hours(leg.minutes[0], leg.minutes[1])}</span>
        {leg.kind === "rough" ? <span>{e.rough}</span> : <span>{bits.join(" · ")}</span>}
        {leg.night && (
          <span className="inline-flex items-center gap-1"><Moon className="size-3" aria-hidden /> {e.night}</span>
        )}
        {long && <span className="text-signal">· {e.longDay}</span>}
      </p>
    </div>
  );
}

export function MetricsLine({ m, className }: { m: RouteMetrics; className?: string }) {
  const { t } = useI18n();
  const hours = useHours();
  if (!m.legs.length) return null;
  return (
    <p className={cn("text-sm text-ink/80", className)}>
      {t.engine.total(hours(m.total[0], m.total[1]))}
      {m.longest && <> · {t.engine.longest(hours(m.longest.minutes[0], m.longest.minutes[1]))}</>}
      {m.longDays > 0 && <span className="text-signal"> · {t.engine.longDays(m.longDays)}</span>}
    </p>
  );
}

function reasons(p: Proposal, current: Proposal, t: ReturnType<typeof useI18n>["t"], hours: ReturnType<typeof useHours>) {
  const e = t.engine;
  const out: string[] = [];
  const saved = (current.metrics.total[0] + current.metrics.total[1]) / 2 - (p.metrics.total[0] + p.metrics.total[1]) / 2;
  if (p.strategy !== "current" && saved >= 30) out.push(e.saves(hours(saved, saved).replace("≈ ", "≈ ")));
  if (p.metrics.longDays === 0) out.push(e.noLong);
  else out.push(e.longDays(p.metrics.longDays));
  if (p.metrics.reservations) out.push(e.reservations(p.metrics.reservations));
  if (p.metrics.rough) out.push(e.roughLegs(p.metrics.rough));
  return out;
}

/** Compares the current order with optimised alternatives. Applying is always the user's choice. */
export function ImprovePanel({
  open, onClose, origin, stops, onApply, roundTrip = false,
}: {
  open: boolean; onClose: () => void; origin: string; stops: Stop[]; onApply: (next: Stop[]) => void; roundTrip?: boolean;
}) {
  const { t, locale } = useI18n();
  const e = t.engine;
  const hours = useHours();
  const list = useMemo(() => (open && stops.length >= 2 ? proposals(origin, stops.map((s) => s.destinationId), roundTrip) : []), [open, origin, stops, roundTrip]);
  const current = list[0];

  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => ev.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-50 bg-deep/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={e.panelTitle}
            className="fixed inset-x-0 bottom-0 z-50 max-h-[88svh] overflow-y-auto rounded-t-xl bg-bg p-5 pb-10 shadow-lift sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-0 sm:h-dvh sm:max-h-none sm:w-[30rem] sm:rounded-none sm:p-8"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 300 }}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-serif text-3xl text-night">{e.panelTitle}</h2>
              <button onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-surface" aria-label={t.a11y.close}>
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-2 text-sm text-ink/75">{e.panelBody}</p>
            {stops.length < 2 ? (
              <p className="mt-8 text-ink/80">{e.needTwo}</p>
            ) : (
              <>
                {list.length === 1 && <p className="mt-6 border-l-2 border-sage pl-3 text-ink">{e.already}</p>}
                <ol className="mt-6 space-y-4">
                  {list.map((p) => (
                    <li key={p.strategy} className={cn("rounded-sm p-4", p.strategy === "current" ? "border border-line" : "bg-paper shadow-soft")}>
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="font-serif text-xl text-night">{e.strategies[p.strategy]}</h3>
                        <span className="text-sm font-medium text-ink">{hours(p.metrics.total[0], p.metrics.total[1])}</span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-ink/80">
                        {[origin, ...p.order.map((i) => stops[i].destinationId)].map((id) => dName(destinationById[id], locale)).join(" → ")}
                      </p>
                      <ul className="mt-3 space-y-1 text-sm text-muted">
                        {reasons(p, current, t, hours).map((r) => <li key={r}>— {r}</li>)}
                      </ul>
                      {p.strategy !== "current" && (
                        <Button
                          variant="signal"
                          size="sm"
                          className="mt-4"
                          onClick={() => {
                            onApply(p.order.map((i) => stops[i]));
                            onClose();
                          }}
                        >
                          {e.use}
                        </Button>
                      )}
                    </li>
                  ))}
                </ol>
                <p className="mt-6 text-xs text-muted">{e.legend}</p>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export type { Leg };
