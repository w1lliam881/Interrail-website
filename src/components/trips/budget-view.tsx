"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, X } from "lucide-react";
import { formatCurrency, formatDate, useI18n } from "@/i18n/provider";
import { tripActions } from "@/features/trips/store";
import { currencyValues, expenseCategories, type Expense, type ExpenseCategory, type Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const catColor: Record<ExpenseCategory, string> = {
  transport: "bg-night",
  accommodation: "bg-forest-light",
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
      {/* Overview */}
      {trip.budget > 0 ? (
        <div>
          <p className="font-serif text-4xl text-night">{money(paid + planned)}</p>
          <p className="mt-1 text-sm text-muted">{b.of(money(paid + planned), money(trip.budget))}</p>
          <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-line" role="img" aria-label={b.of(money(paid + planned), money(trip.budget))}>
            <motion.span className="bg-night" initial={{ width: 0 }} animate={{ width: `${(paid / scale) * 100}%` }} transition={{ duration: 0.6 }} />
            <motion.span className="bg-[repeating-linear-gradient(45deg,#365a47_0_4px,#78947a_4px_8px)]" initial={{ width: 0 }} animate={{ width: `${(planned / scale) * 100}%` }} transition={{ duration: 0.6, delay: 0.1 }} />
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
            <div><dt className="text-muted">{b.paid}</dt><dd className="font-medium text-night">{money(paid)}</dd></div>
            <div><dt className="text-muted">{b.planned}</dt><dd className="font-medium text-night">{money(planned)}</dd></div>
            <div><dt className="text-muted">{left < 0 ? b.over : b.left}</dt><dd className={cn("font-medium", left < 0 ? "text-signal" : "text-forest-light")}>{money(Math.abs(left))}</dd></div>
          </dl>
        </div>
      ) : (
        <p className="text-ink/75">{b.noBudget}</p>
      )}

      {byCat.length > 0 && (
        <ul className="mt-6 space-y-2">
          {byCat.map(({ c, sum }) => (
            <li key={c} className="grid grid-cols-[7rem_1fr_auto] items-center gap-3 text-sm">
              <span className="text-ink/80">{b.categories[c]}</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-line"><span className={cn("block h-full rounded-full", catColor[c])} style={{ width: `${(sum / (paid + planned)) * 100}%` }} /></span>
              <span className="tabular-nums text-ink">{money(sum)}</span>
            </li>
          ))}
        </ul>
      )}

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
  const { t } = useI18n();
  const b = t.budget;
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState(trip.currency);
  const [category, setCategory] = useState<ExpenseCategory>("transport");
  const [date, setDate] = useState(trip.startDate);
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
        <label className="text-xs text-muted">{b.date}<input type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} required /></label>
        <label className="col-span-2 text-xs text-muted sm:col-span-4">{b.description}<input className={field} maxLength={200} value={description} onChange={(e) => setDescription(e.target.value)} /></label>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={isEstimate} onChange={(e) => setIsEstimate(e.target.checked)} className="size-4 accent-[#C4452D]" /> {b.estimate}
      </label>
      <div className="mt-4 flex gap-2">
        <Button type="submit" size="sm">{b.save}</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>{b.cancel}</Button>
      </div>
    </form>
  );
}
