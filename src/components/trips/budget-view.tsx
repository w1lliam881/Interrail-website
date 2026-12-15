"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, X } from "lucide-react";
import { formatCurrency, formatDate, useI18n } from "@/i18n/provider";
import { tripActions } from "@/features/trips/store";
import { budgetBreakdown, placeForDate } from "@/features/trips/budget";
import { estimateTrip } from "@/features/trips/estimate";
import { dName } from "@/features/destinations/util";
import { destinationById } from "@/features/destinations/data";
import { budgetLevels, currencyValues, estimateCategories, expenseCategories, type Expense, type ExpenseCategory, type Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const catColor: Record<ExpenseCategory, string> = {
  transport: "bg-night",
  accommodation: "bg-alpine",
  food: "bg-sand",
  activities: "bg-rail",
  other: "bg-sage",
};

/** Trip budget: paid vs planned per category. Only the trip currency is totalled; others are listed, not converted. */
export function BudgetView({ trip }: { trip: Trip }) {
  const { t, locale } = useI18n();
  const b = t.budget;
  const [adding, setAdding] = useState(false);
  const money = (n: number, c = trip.currency) => formatCurrency(n, c, locale);
  const main = trip.expenses.filter((e) => e.currency === trip.currency);
  const other = trip.expenses.filter((e) => e.currency !== trip.currency);
  const paid = main.filter((e) => !e.isEstimate).reduce((s, e) => s + e.amount, 0);
  const planned = main.filter((e) => e.isEstimate).reduce((s, e) => s + e.amount, 0);
  const left = trip.budget - paid - planned;
  const byCat = useMemo(
    () => expenseCategories.map((c) => ({ c, sum: main.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0) })).filter((x) => x.sum > 0),
    [main],
  );
  const scale = Math.max(trip.budget, paid + planned) || 1;
  const sorted = [...trip.expenses].sort((a, z) => z.date.localeCompare(a.date));

  const remove = (e: Expense) => {
    const before = trip.expenses;
    tripActions.setExpenses(trip.id, trip.expenses.filter((x) => x.id !== e.id));
    toast(b.removed, { actionLabel: t.journey.undo, action: () => tripActions.setExpenses(trip.id, before) });
  };

  return (
    <section className="mt-6" aria-label={b.tab}>
      <Estimate trip={trip} money={money} />
      <h2 className="mb-3 mt-10 font-mono text-[11px] uppercase tracking-[0.16em] text-sand">{b.actualTitle}</h2>
      {/* Overview */}
      {trip.budget > 0 ? (
        <div>
          <p className="font-serif text-4xl text-night">{money(paid + planned)}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted">{b.of(money(paid + planned), money(trip.budget))} <BudgetInline trip={trip} compact /></p>
          <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-line" role="img" aria-label={b.of(money(paid + planned), money(trip.budget))}>
            <motion.span className="bg-night" initial={{ width: 0 }} animate={{ width: `${(paid / scale) * 100}%` }} transition={{ duration: 0.6 }} />
            <motion.span className="bg-[repeating-linear-gradient(45deg,var(--chart-4)_0_4px,var(--chart-3)_4px_8px)]" initial={{ width: 0 }} animate={{ width: `${(planned / scale) * 100}%` }} transition={{ duration: 0.6, delay: 0.1 }} />
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
            <div><dt className="text-muted">{b.paid}</dt><dd className="font-medium text-night">{money(paid)}</dd></div>
            <div><dt className="text-muted">{b.planned}</dt><dd className="font-medium text-night">{money(planned)}</dd></div>
            <div><dt className="text-muted">{left < 0 ? b.over : b.left}</dt><dd className={cn("font-medium", left < 0 ? "text-signal" : "text-forest-light")}>{money(Math.abs(left))}</dd></div>
          </dl>
        </div>
      ) : (
        <div>
          {paid + planned > 0 && <p className="mb-3 font-serif text-4xl text-night">{money(paid + planned)}</p>}
          <p className="text-ink">{b.noBudgetInline}</p>
          <BudgetInline trip={trip} />
        </div>
      )}

      {byCat.length > 0 && (
        <ul className="mt-6 space-y-2">
          {byCat.map(({ c, sum }) => (
            <li key={c} className="grid grid-cols-[7rem_1fr_auto] items-center gap-3 text-sm">
              <span className="text-ink">{b.categories[c]}</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-line"><span className={cn("block h-full rounded-full", catColor[c])} style={{ width: `${(sum / (paid + planned)) * 100}%` }} /></span>
              <span className="tabular-nums text-ink">{money(sum)}</span>
            </li>
          ))}
        </ul>
      )}

      <ByPlace trip={trip} money={money} />

      {/* Add */}
      <div className="mt-8">
        <AnimatePresence initial={false} mode="wait">
          {adding ? (
            <motion.div key="form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <ExpenseForm trip={trip} onDone={() => setAdding(false)} />
            </motion.div>
          ) : (
            <motion.div key="btn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Button variant="signal" onClick={() => setAdding(true)}><Plus className="size-4" aria-hidden /> {b.add}</Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* List */}
      {sorted.length === 0 ? (
        <p className="mt-6 text-sm text-muted">{b.empty}</p>
      ) : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {sorted.map((e) => (
            <li key={e.id} className="group flex items-center gap-3 py-3">
              <span className={cn("size-2.5 shrink-0 rounded-full", catColor[e.category])} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-night">{e.description || b.categories[e.category]}</p>
                <p className="text-xs text-muted">
                  {formatDate(e.date, locale, { day: "numeric", month: "short" })} · {b.categories[e.category]} · {e.isEstimate ? b.planned : b.paid}
                </p>
              </div>
              <span className={cn("tabular-nums", e.isEstimate ? "text-muted" : "text-night")}>{money(e.amount, e.currency)}</span>
              <button onClick={() => remove(e)} className="text-muted hover:text-signal [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus:opacity-100" aria-label={t.app.builder.remove}>
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {other.length > 0 && <p className="mt-3 text-xs text-muted">{b.otherCurrencies}</p>}
    </section>
  );
}

const field = "mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-2 text-sm text-night outline-none focus:border-night";

function ExpenseForm({ trip, onDone }: { trip: Trip; onDone: () => void }) {
  const { t, locale } = useI18n();
  const b = t.budget;
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState(trip.currency);
  const [category, setCategory] = useState<ExpenseCategory>("transport");
  const [date, setDate] = useState(() => {
    const today = new Date().toISOString().slice(0, 10);
    return placeForDate(trip, today) ? today : trip.startDate;
  });
  const [description, setDescription] = useState("");
  const [isEstimate, setIsEstimate] = useState(false);
  const value = Number(amount.replace(",", "."));
  return (
    <form
      className="rounded-md bg-paper p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!(value >= 0) || amount === "") return;
        tripActions.saveExpense(trip.id, { amount: value, currency, category, date, description: description.trim(), isEstimate });
        onDone();
      }}
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="text-xs text-muted">{b.amount}<input inputMode="decimal" className={field} value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus /></label>
        <label className="text-xs text-muted">{b.currency}
          <select className={field} value={currency} onChange={(e) => setCurrency(e.target.value as typeof currency)}>{currencyValues.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="text-xs text-muted">{b.category}
          <select className={field} value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
            {expenseCategories.map((c) => <option key={c} value={c}>{b.categories[c]}</option>)}
          </select>
        </label>
        <label className="text-xs text-muted">{b.date}<input type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} required />
          <span className="mt-1 block text-[11px] text-muted" aria-live="polite">{(() => {
            const stopId = /^\d{4}-\d{2}-\d{2}$/.test(date) ? placeForDate(trip, date) : null;
            const dest = stopId ? destinationById[trip.stops.find((x) => x.id === stopId)?.destinationId ?? ""] : null;
            return dest ? b.countsFor(dName(dest, locale)) : b.countsOutside;
          })()}</span>
        </label>
        <label className="col-span-2 text-xs text-muted sm:col-span-4">{b.description}<input className={field} maxLength={200} value={description} onChange={(e) => setDescription(e.target.value)} /></label>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={isEstimate} onChange={(e) => setIsEstimate(e.target.checked)} className="size-4 accent-forest" /> {b.estimate}
      </label>
      <div className="mt-4 flex gap-2">
        <Button type="submit" size="sm">{b.save}</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>{b.cancel}</Button>
      </div>
    </form>
  );
}

/** Set or change the trip budget right where it matters – no detour via the trip settings. */
function BudgetInline({ trip, compact = false }: { trip: Trip; compact?: boolean }) {
  const { t } = useI18n();
  const b = t.budget;
  const [open, setOpen] = useState(!compact);
  const [value, setValue] = useState(trip.budget ? String(trip.budget) : "");
  const n = Number(value.replace(/\s/g, "").replace(",", "."));
  const valid = value.trim() !== "" && Number.isFinite(n) && n >= 0 && n <= 10_000_000;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="text-night underline decoration-line underline-offset-4 hover:decoration-signal">{b.changeBudget}</button>;
  return (
    <form
      className={cn("flex flex-wrap items-end gap-2", compact ? "mt-2 w-full" : "mt-3")}
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        tripActions.update(trip.id, { budget: Math.round(n) });
        toast(b.budgetSaved);
        if (compact) setOpen(false);
      }}
    >
      <label className="text-sm text-muted">{b.budgetLabel}
        <span className="mt-1 flex items-center rounded-md border border-line bg-surface focus-within:border-night">
          <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={value !== "" && !valid} className="w-32 bg-transparent px-3 py-2 text-night outline-none" />
          <span className="pr-3 text-sm text-muted">{trip.currency}</span>
        </span>
      </label>
      <Button type="submit" variant="signal" disabled={!valid}>{b.saveBudget}</Button>
      {compact && <button type="button" onClick={() => setOpen(false)} className="px-2 py-2 text-sm text-muted hover:text-night">{t.app.form.cancel}</button>}
    </form>
  );
}

/** Spending per place (by expense date) and per day – so the user doesn't have to add it up. */
function ByPlace({ trip, money }: { trip: Trip; money: (n: number) => string }) {
  const { t, locale } = useI18n();
  const b = t.budget;
  const data = useMemo(() => budgetBreakdown(trip), [trip]);
  if (!data.total || !data.places.length) return null;
  const max = Math.max(...data.places.map((p) => p.total), 1);
  return (
    <section className="mt-8" aria-labelledby="byplace-h">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="byplace-h" className="font-mono text-[11px] uppercase tracking-[0.16em] text-sand">{b.byPlace}</h3>
        <p className="text-sm text-muted">{b.perDay(money(Math.round(data.perDay)), data.days)}</p>
      </div>
      <ul className="mt-3 space-y-2.5">
        {data.places.map((p) => (
          <li key={p.stopId} className="grid grid-cols-[minmax(0,8rem)_1fr_auto] items-center gap-3 text-sm">
            <span className="truncate text-ink">{dName(p.destination, locale)}</span>
            <span className="h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-sand" style={{ width: `${(p.total / max) * 100}%` }} /></span>
            <span className="text-right tabular-nums text-ink">{p.total ? money(p.total) : "–"}{p.total > 0 && <span className="block text-[11px] text-muted">{b.perNight(money(Math.round(p.perNight)))}</span>}</span>
          </li>
        ))}
      </ul>
      {data.outside > 0 && <p className="mt-3 text-xs text-muted">{b.outside(money(data.outside), data.outsideCount)}</p>}
      <p className="mt-2 text-xs text-muted">{b.byDateNote}</p>
    </section>
  );
}

/**
 * The trip's estimated cost from a visible model (level × price level of each country), adjustable by the user.
 * Clearly an estimate: no prices are looked up and nothing is presented as a quote.
 */
function Estimate({ trip, money }: { trip: Trip; money: (n: number) => string }) {
  const { t, locale } = useI18n();
  const b = t.budget;
  const e = useMemo(() => estimateTrip(trip), [trip]);
  const [open, setOpen] = useState(false);
  const pl = trip.planning;
  const setPlanning = (patch: Partial<Trip["planning"]>) => tripActions.update(trip.id, { planning: { ...pl, ...patch } });
  if (!trip.stops.length) return null;
  const firstCc = e.places[0]?.destination.cc ?? "DE";
  const model = e.model(firstCc);
  return (
    <section aria-labelledby="est-h" className="rounded-md border border-line p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="est-h" className="font-mono text-[11px] uppercase tracking-[0.16em] text-sand">{b.estTitle}</h2>
          <p className="mt-1 font-serif text-4xl text-night">≈ {money(e.total > 2000 ? Math.round(e.total / 100) * 100 : Math.round(e.total))}</p>
          <p className="text-sm text-muted">{b.estSub(money(Math.round(e.perDay)), e.people)}</p>
        </div>
        <div className="inline-flex rounded-full border border-line p-0.5" role="group" aria-label={b.levelLabel}>
          {budgetLevels.map((lv) => (
            <button key={lv} type="button" aria-pressed={pl.budgetLevel === lv} onClick={() => setPlanning({ budgetLevel: lv })}
              className={cn("rounded-full px-3 py-1.5 text-sm transition-colors", pl.budgetLevel === lv ? "bg-forest text-ivory" : "text-ink hover:text-night")}>{b.levels[lv]}</button>
          ))}
        </div>
      </div>
      <ul className="mt-5 divide-y divide-line border-y border-line text-sm">
        {e.places.map((p) => (
          <li key={p.stopId} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 py-2">
            <span className="min-w-0 truncate text-ink">{dName(p.destination, locale)} <span className="text-xs text-muted">· {t.story.nights(p.nights)} · {b.priceLevels[p.level]}</span></span>
            <span className="text-right tabular-nums text-night">{money(p.total)}<span className="block text-[11px] text-muted">{b.perPersonDay(money(p.perPersonDay))}</span></span>
          </li>
        ))}
        {e.reservations > 0 && (
          <li className="grid grid-cols-[1fr_auto] gap-x-3 py-2"><span className="text-ink">{b.reservations(e.reservations, money(e.perReservation))}</span><span className="tabular-nums text-night">{money(e.reservationTotal)}</span></li>
        )}
        {e.passTotal > 0 && <li className="grid grid-cols-[1fr_auto] gap-x-3 py-2"><span className="text-ink">{b.passLine}</span><span className="tabular-nums text-night">{money(e.passTotal)}</span></li>}
        {e.ticketTotal > 0 && <li className="grid grid-cols-[1fr_auto] gap-x-3 py-2"><span className="text-ink">{b.ticketLine}</span><span className="tabular-nums text-night">{money(e.ticketTotal)}</span></li>}
      </ul>
      <p className="mt-3 text-xs text-muted">{b.estNote}{e.approxFx && ` ${b.fxNote}`}{trip.pass && !pl.passPrice && !pl.passPurchased && ` ${b.passMissing}`}{pl.passPurchased && ` ${b.passBought}`}</p>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="mt-3 text-sm text-night underline decoration-line underline-offset-4 hover:decoration-signal">{b.adjust} {open ? "▴" : "▾"}</button>
      {open && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {estimateCategories.map((c) => (
            <label key={c} className="text-xs text-muted">{b.estCats[c]}
              <input inputMode="decimal" placeholder={String(model[c])} defaultValue={pl.costs[c] ?? ""}
                onBlur={(ev) => { const v = ev.target.value.trim(); const n = Number(v.replace(",", ".")); setPlanning({ costs: { ...pl.costs, [c]: v === "" || !Number.isFinite(n) ? undefined : Math.max(0, n) } }); }}
                className="mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-2 text-sm text-night outline-none focus:border-night" />
            </label>
          ))}
          <label className="text-xs text-muted">{b.perReservationLabel}
            <input inputMode="decimal" placeholder={String(e.perReservation)} defaultValue={pl.reservationCost ?? ""}
              onBlur={(ev) => { const n = Number(ev.target.value.replace(",", ".")); setPlanning({ reservationCost: ev.target.value.trim() === "" || !Number.isFinite(n) ? null : Math.max(0, n) }); }}
              className="mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-2 text-sm text-night outline-none focus:border-night" />
          </label>
          <label className="text-xs text-muted">{b.passPriceLabel}
            <input inputMode="decimal" defaultValue={pl.passPrice ?? ""}
              onBlur={(ev) => { const n = Number(ev.target.value.replace(",", ".")); setPlanning({ passPrice: ev.target.value.trim() === "" || !Number.isFinite(n) ? null : Math.max(0, n) }); }}
              className="mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-2 text-sm text-night outline-none focus:border-night" />
          </label>
          <label className="text-xs text-muted">{b.trainMode}
            <select value={pl.travelMode} onChange={(ev) => setPlanning({ travelMode: ev.target.value as "pass" | "tickets" })} className="mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-2 text-sm text-night">
              <option value="pass">{t.planner.modes.pass}</option>
              <option value="tickets">{t.planner.modes.tickets}</option>
            </select>
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
            <input type="checkbox" checked={pl.passPurchased} onChange={(ev) => setPlanning({ passPurchased: ev.target.checked })} className="size-4 accent-forest" />{b.passBoughtLabel}
          </label>
          <p className="text-xs text-muted sm:col-span-3">{b.adjustNote(trip.currency)}</p>
        </div>
      )}
    </section>
  );
}
