"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { formatCurrency, formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { estimateTrip } from "@/features/trips/estimate";
import { tripActions } from "@/features/trips/store";
import { expenseCategories, type ExpenseCategory } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { StatusTag } from "@/components/ui/status-tag";
import { cn } from "@/lib/utils";
import { wsCopy } from "../workspace-copy";
import { BudgetView } from "../budget-view";
import type { WorkspaceCtx } from "../trip-workspace";
import { Section } from "./ui";

const catColor: Record<ExpenseCategory, string> = { transport: "bg-night", accommodation: "bg-alpine", food: "bg-sand", activities: "bg-rail", other: "bg-sage" };

/** Estimated cost (recalculated on every edit) vs the target, by category, place and day – then the user's own expenses. */
export function BudgetTab({ trip }: WorkspaceCtx) {
  const { locale } = useI18n();
  const c = useCopy(wsCopy).bu;
  const est = useMemo(() => estimateTrip(trip), [trip]);
  const money = (n: number) => formatCurrency(n, trip.currency, locale);
  const maxStop = Math.max(1, ...est.stops.map((s) => s.total));
  const maxDay = Math.max(1, ...est.daily.map((d) => d.amount));
  const scale = Math.max(est.total, trip.budget) || 1;

  return (
    <div className="space-y-12 pb-16">
      <Section kicker={c.estimate}>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div>
            <p className="font-serif text-5xl leading-none text-night sm:text-6xl" data-testid="estimate-total">≈ {money(est.total)}</p>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 text-sm text-muted">
              <StatusTag status="estimated" />
              <span>≈ {money(est.perPerson)} {c.perPerson}</span>
              <span>≈ {money(est.perDay)} {c.perDay}</span>
              {est.fromBookings > 0 && <span>{c.fromBookings(money(est.fromBookings))}</span>}
            </p>
          </div>
          <Target trip={trip} />
        </div>

        {/* Stacked bar: categories against the target */}
        <div className="relative mt-6">
          <div className="flex h-3 overflow-hidden rounded-sm bg-line" role="img" aria-label={`${c.estimate}: ${money(est.total)}`}>
            {expenseCategories.map((k) => (
              <motion.span key={k} className={catColor[k]} initial={false} animate={{ width: `${(est.byCategory[k] / scale) * 100}%` }} transition={{ duration: 0.5 }} />
            ))}
          </div>
          {trip.budget > 0 && (
            <span className="absolute -top-1.5 h-6 w-0.5 bg-night" style={{ left: `${Math.min(100, (trip.budget / scale) * 100)}%` }} aria-hidden />
          )}
        </div>
        {trip.budget > 0 && (
          <p className={cn("mt-2 text-sm", est.overBy > 0 ? "text-signal" : "text-forest-light")}>
            {est.overBy > 0 ? c.overTarget(money(est.overBy)) : c.underTarget(money(-est.overBy))}
          </p>
        )}
        <p className="mt-4 max-w-2xl text-xs leading-relaxed text-muted">{c.estimateBody} {c.ratesNote}</p>
      </Section>

      <div className="grid gap-12 lg:grid-cols-2">
        <Section kicker={c.byCategory}>
          <ul className="divide-y divide-line border-y border-line">
            {expenseCategories.map((k) => (
              <li key={k} className="flex items-center gap-3 py-2.5 text-sm">
                <span className={cn("size-2.5 shrink-0 rounded-sm", catColor[k])} aria-hidden />
                <span className="flex-1 text-ink">{c.cats[k]}</span>
                <span className="tabular-nums text-night">{money(est.byCategory[k])}</span>
              </li>
            ))}
          </ul>
          {est.pass && <p className="mt-2 text-xs text-muted">{c.pass}: {money(est.pass.amount)}{est.pass.booked && ` · ${c.booked}`}</p>}
        </Section>

        <Section kicker={c.byPlace}>
          <ul className="space-y-2.5">
            {est.stops.filter((s) => s.nights > 0).map((s) => (
              <li key={s.stopId} className="grid grid-cols-[minmax(0,8rem)_1fr_auto] items-center gap-3 text-sm">
                <span className="truncate text-ink">{destinationById[s.destinationId] ? dName(destinationById[s.destinationId], locale) : s.destinationId}
                  <span className="block text-[11px] text-muted">{c.nights(s.nights)}{s.bookedStay && ` · ${c.booked}`}</span>
                </span>
                <span className="h-1.5 overflow-hidden rounded-full bg-line"><motion.span className="block h-full bg-sand" initial={false} animate={{ width: `${(s.total / maxStop) * 100}%` }} /></span>
                <span className="text-right tabular-nums text-night">{money(s.total)}</span>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      {est.daily.length > 0 && (
        <Section kicker={c.byDay}>
          <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <ol className="flex h-40 min-w-max items-end gap-1.5">
              {est.daily.map((d) => (
                <li key={d.date} className="flex w-9 flex-col items-center gap-1" title={`${formatDate(d.date, locale, { day: "numeric", month: "short" })}: ${money(d.amount)}`}>
                  <motion.span className="w-full rounded-t-sm bg-alpine/80" initial={false} animate={{ height: `${Math.max(4, (d.amount / maxDay) * 110)}px` }} />
                  <span className="meta text-[9px] text-muted">{formatDate(d.date, locale, { day: "numeric" })}</span>
                </li>
              ))}
            </ol>
          </div>
        </Section>
      )}

      <Section kicker={c.actual}>
        <p className="max-w-xl text-sm text-muted">{c.actualBody}</p>
        <BudgetView trip={trip} />
      </Section>
    </div>
  );
}

function Target({ trip }: { trip: Trip }) {
  const { locale } = useI18n();
  const c = useCopy(wsCopy).bu;
  const [v, setV] = useState(trip.budget ? String(trip.budget) : "");
  const [open, setOpen] = useState(false);
  const n = Number(v.replace(/\s/g, "").replace(",", "."));
  if (!open)
    return (
      <div className="text-right">
        <p className="meta text-muted">{c.target}</p>
        <p className="font-serif text-2xl text-night">{trip.budget > 0 ? formatCurrency(trip.budget, trip.currency, locale) : c.noTarget}</p>
        <button onClick={() => setOpen(true)} className="text-sm text-muted underline decoration-line underline-offset-4 hover:text-night">{c.setTarget}</button>
      </div>
    );
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!Number.isFinite(n) || n < 0) return;
        tripActions.update(trip.id, { budget: Math.round(n) });
        toast(c.target + " ✓");
        setOpen(false);
      }}
    >
      <label className="text-xs text-muted">{c.target}
        <span className="mt-1 flex items-center rounded-sm border border-line bg-surface focus-within:border-night">
          <input autoFocus inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} className="w-28 bg-transparent px-2.5 py-2 text-sm text-night outline-none" />
          <span className="pr-2.5 text-xs text-muted">{trip.currency}</span>
        </span>
      </label>
      <button type="submit" className="rounded-sm bg-rail px-3 py-2 text-sm font-medium text-white hover:bg-rail-dark">OK</button>
    </form>
  );
}

type Trip = WorkspaceCtx["trip"];
