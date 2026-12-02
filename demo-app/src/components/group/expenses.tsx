"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Pencil, PiggyBank, Plus, Trash2, Undo2 } from "lucide-react";
import { formatCurrency, formatDate } from "@/i18n/provider";
import { groupActions, ME_ID } from "@/features/trips/group";
import { groupMoney, SETTLE_EPSILON } from "@/features/trips/settle";
import { expenseCategories, type ExpenseCategory, type GroupExpense, type Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { Avatar } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { firstName, fullName, inputCls, labelCls, PanelHeader, useGroup } from "./shared";
import { notifyGroup } from "./sim";
import { groupCopy } from "./copy";

export function ExpensesPanel({ trip }: { trip: Trip }) {
  const { c, locale, canEdit } = useGroup(trip);
  const g = trip.group!;
  const money = useMemo(() => groupMoney(g), [g]);
  const fmt = (v: number) => formatCurrency(v, trip.currency, locale);
  const [editing, setEditing] = useState<GroupExpense | "new" | null>(null);
  const mine = money.balances[ME_ID] ?? 0;
  const pct = money.budgetTotal > 0 ? Math.min(100, (money.spent / money.budgetTotal) * 100) : 0;
  const over = money.remaining < 0;
  const maxAbs = Math.max(1, ...Object.values(money.balances).map(Math.abs));
  const people = g.members.filter((m) => m.status === "joined" || money.balances[m.userId]);
  const expenses = [...g.expenses].sort((a, b) => (b.date || b.createdAt).localeCompare(a.date || a.createdAt));

  const remove = (e: GroupExpense) => {
    groupActions.removeExpense(trip.id, e.id);
    toast(c.expenseDeleted, { actionLabel: c.undo, action: () => groupActions.restoreExpense(trip.id, e) });
  };
  const settle = (from: string, to: string, amount: number) => {
    groupActions.markSettled(trip.id, { from, to, amount });
    groupActions.systemLine(trip.id, c.sys.settled(firstName(from, c), to === ME_ID ? c.youObj : firstName(to), fmt(amount)));
    toast(c.paidToast);
  };

  return (
    <div className="space-y-8">
      <PanelHeader title={c.budgetTitle} lead={c.budgetLead} />

      {/* Overview */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label={c.budgetTitle}>
        <Stat label={c.totalBudget} value={fmt(money.budgetTotal)}>
          <BudgetPerPerson trip={trip} disabled={!canEdit} />
        </Stat>
        <Stat label={c.spent} value={fmt(money.spent)}>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label={c.spent}>
            <div className={cn("h-full rounded-full transition-[width] duration-500", over ? "bg-rail" : "bg-forest-light")} style={{ width: `${pct}%` }} />
          </div>
        </Stat>
        <Stat label={over ? c.overBudget : c.remaining} value={fmt(Math.abs(money.remaining))} tone={over ? "warn" : "ok"}>
          <p className="mt-2 text-xs text-muted">{c.shareOf(fmt(money.shareOf[ME_ID] ?? 0))}</p>
        </Stat>
        <Stat label={c.yourBalance} value={Math.abs(mine) < SETTLE_EPSILON ? c.even : fmt(Math.abs(mine))} tone={mine > SETTLE_EPSILON ? "ok" : mine < -SETTLE_EPSILON ? "warn" : undefined} dark>
          <p className="mt-2 text-xs text-deep/70">{mine > SETTLE_EPSILON ? c.owedToYou : mine < -SETTLE_EPSILON ? c.youOwe : c.settleNone}</p>
        </Stat>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Expenses list */}
        <section aria-labelledby="gx-list">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 id="gx-list" className="font-serif text-xl text-night">{c.expensesTitle}</h3>
            {canEdit && (
              <button onClick={() => setEditing("new")} className="inline-flex h-10 items-center gap-2 rounded-full bg-rail px-4 text-sm font-medium text-white hover:bg-rail-dark">
                <Plus className="size-4" aria-hidden /> {c.addExpense}
              </button>
            )}
          </div>
          {expenses.length === 0 ? (
            <p className="rounded-md border border-dashed border-line p-8 text-center text-sm text-muted">{c.noExpenses}</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {expenses.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar userId={e.paidBy} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-night">{e.title}</p>
                    <p className="text-xs leading-relaxed text-muted">
                      <span className="meta mr-1.5">{c.categories[e.category]}</span>
                      {e.date ? `${formatDate(e.date, locale)} · ` : ""}
                      {c.paidLine(firstName(e.paidBy, c), e.splitAmong.length, fmt(e.amount / Math.max(1, e.splitAmong.length)))}
                    </p>
                  </div>
                  <span className="font-mono text-sm tabular-nums text-night">{fmt(e.amount)}</span>
                  {canEdit && (
                    <span className="flex">
                      <button onClick={() => setEditing(e)} className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-night" aria-label={`${c.editExpense}: ${e.title}`}>
                        <Pencil className="size-4" aria-hidden />
                      </button>
                      <button onClick={() => remove(e)} className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-signal" aria-label={`${c.deleteExpense}: ${e.title}`}>
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}

          {/* Kitty */}
          <section className="mt-8 rounded-md border border-line bg-paper p-5" aria-labelledby="gx-kitty">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 id="gx-kitty" className="flex items-center gap-2 font-serif text-xl text-night"><PiggyBank className="size-5 text-sand" aria-hidden /> {c.kittyTitle}</h3>
                <p className="mt-1 max-w-md text-sm text-muted">{c.kittyLead}</p>
              </div>
              <p className="text-right">
                <span className="meta block text-muted">{c.kittyTotal}</span>
                <span className="font-serif text-2xl text-night">{fmt(money.kitty)}</span>
              </p>
            </div>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {g.members.filter((m) => m.status === "joined").map((m) => (
                <li key={m.userId} className="flex items-center gap-3 rounded-md bg-surface/60 px-3 py-2">
                  <Avatar userId={m.userId} size={30} />
                  <span className="min-w-0 flex-1 truncate text-sm text-night">{firstName(m.userId, c)}</span>
                  <ContributionInput trip={trip} userId={m.userId} value={g.contributions[m.userId] ?? 0} disabled={!canEdit && m.userId !== ME_ID} label={c.contribution(fullName(m.userId))} />
                </li>
              ))}
            </ul>
          </section>
        </section>

        {/* Balances + settle up */}
        <aside className="space-y-6">
          <section className="rounded-md border border-line bg-paper p-5" aria-labelledby="gx-bal">
            <h3 id="gx-bal" className="font-serif text-xl text-night">{c.balancesTitle}</h3>
            <p className="mt-0.5 text-xs text-muted">{c.balanceHelp}</p>
            <ul className="mt-4 space-y-3">
              {people.map((m) => {
                const b = money.balances[m.userId] ?? 0;
                const w = (Math.abs(b) / maxAbs) * 50;
                return (
                  <li key={m.userId} className="grid grid-cols-[auto_1fr_auto] items-center gap-3">
                    <Avatar userId={m.userId} size={28} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-night">{firstName(m.userId, c)}</span>
                      <span className="relative mt-1 block h-1.5 rounded-full bg-surface" aria-hidden>
                        <span className="absolute inset-y-0 left-1/2 w-px bg-line" />
                        <span
                          className={cn("absolute inset-y-0 rounded-full transition-all duration-500", b >= 0 ? "bg-forest-light" : "bg-rail")}
                          style={b >= 0 ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }}
                        />
                      </span>
                    </span>
                    <span className={cn("font-mono text-sm tabular-nums", b > SETTLE_EPSILON ? "text-forest" : b < -SETTLE_EPSILON ? "text-signal" : "text-muted")}>
                      {b > SETTLE_EPSILON ? "+" : b < -SETTLE_EPSILON ? "−" : ""}{fmt(Math.abs(b))}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-md border border-line bg-paper p-5" aria-labelledby="gx-settle">
            <h3 id="gx-settle" className="font-serif text-xl text-night">{c.settleTitle}</h3>
            <p className="mt-0.5 text-xs text-muted">{c.settleLead}</p>
            {money.transfers.length === 0 ? (
              <p className="mt-4 flex items-center gap-2 rounded-md bg-mint/60 px-3 py-3 text-sm text-forest"><Check className="size-4" aria-hidden /> {c.settleNone}</p>
            ) : (
              <ul className="mt-4 space-y-2.5" aria-live="polite">
                {money.transfers.map((t) => (
                  <li key={`${t.from}-${t.to}`} className="rounded-md border border-line p-3">
                    <div className="flex items-center gap-2">
                      <Avatar userId={t.from} size={28} />
                      <ArrowRight className="size-4 text-muted" aria-hidden />
                      <Avatar userId={t.to} size={28} />
                      <span className="min-w-0 flex-1 text-sm text-ink">
                        <b className="font-medium text-night">{firstName(t.from, c)}</b> {c.pays} <b className="font-medium text-night">{t.to === ME_ID ? c.youObj : firstName(t.to)}</b>
                      </span>
                      <span className="font-mono text-sm tabular-nums text-night">{fmt(t.amount)}</span>
                    </div>
                    {(canEdit || t.from === ME_ID || t.to === ME_ID) && (
                      <button onClick={() => settle(t.from, t.to, t.amount)} className="mt-2.5 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-full border border-line text-xs text-night hover:border-night">
                        <Check className="size-3.5" aria-hidden /> {c.markPaid}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {g.settled.length > 0 && (
              <div className="mt-5 border-t border-line pt-4">
                <p className="meta text-muted">{c.settledTitle}</p>
                <ul className="mt-2 space-y-1.5">
                  {g.settled.map((s) => (
                    <li key={s.at} className="flex items-center gap-2 text-xs text-muted">
                      <Check className="size-3.5 text-forest-light" aria-hidden />
                      <span className="min-w-0 flex-1">{c.sys.settled(firstName(s.from, c), s.to === ME_ID ? c.youObj : firstName(s.to), fmt(s.amount))} · {formatDate(s.at, locale)}</span>
                      {canEdit && (
                        <button onClick={() => groupActions.undoSettled(trip.id, s.at)} className="grid size-7 place-items-center rounded-full hover:bg-surface hover:text-night" aria-label={c.undo} title={c.undo}>
                          <Undo2 className="size-3.5" aria-hidden />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </aside>
      </div>

      <ExpenseDialog trip={trip} expense={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function Stat({ label, value, children, tone, dark }: { label: string; value: string; children?: React.ReactNode; tone?: "ok" | "warn"; dark?: boolean }) {
  return (
    <div className={cn("rounded-md border p-4", dark ? "border-ivory bg-ivory text-deep" : "border-line bg-paper")}>
      <p className={cn("meta", dark ? "text-deep/70" : "text-muted")}>{label}</p>
      <p className={cn("mt-1 font-serif text-2xl tabular-nums sm:text-[1.7rem]", dark ? "text-deep" : tone === "warn" ? "text-signal" : "text-night")}>{value}</p>
      {children}
    </div>
  );
}

function BudgetPerPerson({ trip, disabled }: { trip: Trip; disabled: boolean }) {
  const { c } = useGroup(trip);
  const v = trip.group!.budgetPerPerson;
  const [draft, setDraft] = useState(String(v));
  useEffect(() => setDraft(String(v)), [v]);
  return (
    <label className="mt-2 flex items-center gap-2 text-xs text-muted">
      <span className="sr-only">{c.editPerPerson}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        step={50}
        value={draft}
        disabled={disabled}
        onChange={(e) => {
          setDraft(e.target.value);
          if (e.target.value !== "") groupActions.setBudgetPerPerson(trip.id, Number(e.target.value));
        }}
        className="w-24 rounded-sm border border-line bg-surface px-2 py-1 font-mono text-xs text-night outline-none focus:border-night disabled:opacity-60"
      />
      <span>{trip.currency} {c.perPerson}</span>
    </label>
  );
}

function ContributionInput({ trip, userId, value, disabled, label }: { trip: Trip; userId: string; value: number; disabled: boolean; label: string }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  return (
    <label className="flex items-center gap-1.5">
      <span className="sr-only">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        step={10}
        value={draft}
        disabled={disabled}
        onChange={(e) => {
          setDraft(e.target.value);
          groupActions.setContribution(trip.id, userId, Number(e.target.value || 0));
        }}
        className="w-24 rounded-sm border border-line bg-paper px-2 py-1 text-right font-mono text-sm text-night outline-none focus:border-night disabled:opacity-60"
      />
      <span className="text-xs text-muted">{trip.currency}</span>
    </label>
  );
}

function ExpenseDialog({ trip, expense, onClose }: { trip: Trip; expense: GroupExpense | "new" | null; onClose: () => void }) {
  const { c, locale } = useGroup(trip);
  const joined = trip.group!.members.filter((m) => m.status === "joined").map((m) => m.userId);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState(ME_ID);
  const [split, setSplit] = useState<string[]>(joined);
  const [category, setCategory] = useState<ExpenseCategory>("food");
  const [date, setDate] = useState("");
  const open = expense !== null;
  const editingId = expense && expense !== "new" ? expense.id : null;

  useEffect(() => {
    if (!expense) return;
    if (expense === "new") {
      setTitle(""); setAmount(""); setPaidBy(ME_ID); setSplit(joined); setCategory("food"); setDate(new Date().toISOString().slice(0, 10));
    } else {
      setTitle(expense.title); setAmount(String(expense.amount)); setPaidBy(expense.paidBy); setSplit(expense.splitAmong); setCategory(expense.category); setDate(expense.date);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expense]);

  const n = Number(amount);
  const valid = title.trim().length > 0 && n > 0 && split.length > 0;
  const options = [...new Set([...joined, ...(expense && expense !== "new" ? [expense.paidBy, ...expense.splitAmong] : [])])];
  const fmt = (v: number) => formatCurrency(v, trip.currency, locale);

  const save = () => {
    if (!valid) return;
    const data = { title: title.trim().slice(0, 160), amount: Math.round(n * 100) / 100, paidBy, splitAmong: split, category, date };
    if (editingId) groupActions.updateExpense(trip.id, editingId, data);
    else {
      groupActions.addExpense(trip.id, data);
      groupActions.systemLine(trip.id, c.sys.expense(firstName(paidBy, c), data.title, fmt(data.amount)));
      notifyGroup("expense", trip.id, "expenses", (x) => x.sys.expense(paidBy === ME_ID ? x.you : firstName(paidBy), data.title, formatCurrency(data.amount, trip.currency, x === groupCopy.sv ? "sv" : "en")), () => trip.name);
    }
    toast(c.expenseSaved);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} title={editingId ? c.editExpense : c.addExpense} closeLabel={c.close}>
      <div className="space-y-4">
        <label className="block">
          <span className={labelCls}>{c.expenseTitle}</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder={c.expenseTitlePh} className={inputCls} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={labelCls}>{c.amount} ({trip.currency})</span>
            <input type="number" inputMode="decimal" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={cn(inputCls, "font-mono")} />
          </label>
          <label className="block">
            <span className={labelCls}>{c.date}</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={labelCls}>{c.paidBy}</span>
            <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)} className={inputCls}>
              {options.map((u) => <option key={u} value={u}>{u === ME_ID ? c.you : fullName(u)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>{c.category}</span>
            <select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)} className={inputCls}>
              {expenseCategories.map((k) => <option key={k} value={k}>{c.categories[k]}</option>)}
            </select>
          </label>
        </div>
        <fieldset>
          <legend className={labelCls}>{c.splitAmong}</legend>
          <div className="flex flex-wrap gap-2">
            {options.map((u) => {
              const on = split.includes(u);
              return (
                <button
                  key={u}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSplit(on ? split.filter((x) => x !== u) : [...split, u])}
                  className={cn("inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm transition-colors", on ? "border-night bg-night text-deep" : "border-line text-ink hover:border-night/50")}
                >
                  <Avatar userId={u} size={26} />
                  {firstName(u, c)}
                  {on && <Check className="size-3.5" aria-hidden />}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted">
            {split.length === 0 ? c.needOne : n > 0 ? `${fmt(n / split.length)} × ${split.length}` : ""}
          </p>
        </fieldset>
      </div>
      <div className="mt-6 flex gap-2">
        <button onClick={onClose} className="flex-1 rounded-full border border-line py-3 text-sm text-night hover:border-night">{c.cancel}</button>
        <button onClick={save} disabled={!valid} className="flex-1 rounded-full bg-night py-3 text-sm font-medium text-deep hover:bg-sand disabled:opacity-40">{c.save}</button>
      </div>
    </Dialog>
  );
}
