/**
 * Group money maths (pure functions, single source of truth for the Expenses tab and summaries).
 *
 *  - Each shared expense credits the payer with the full amount and debits everyone it is split among equally.
 *  - A recorded settlement ("from paid to") credits `from` and debits `to`.
 *  - Positive balance = the group owes you; negative = you owe the group.
 *  - `settleUp` turns balances into a short list of transfers (greedy: largest debtor pays largest creditor).
 *
 * Kitty contributions are tracked separately (money collected up front) and do not affect who-owes-whom.
 */
import type { Group } from "./schema";

const round2 = (n: number) => Math.round(n * 100) / 100;
/** Amounts below this (in the trip currency) count as settled – avoids "owes 0.01" rows from rounding. */
export const SETTLE_EPSILON = 0.5;

export type Transfer = { from: string; to: string; amount: number };

export function balances(g: Group): Record<string, number> {
  const b: Record<string, number> = {};
  const add = (id: string, v: number) => (b[id] = (b[id] ?? 0) + v);
  for (const m of g.members) b[m.userId] = 0;
  for (const e of g.expenses) {
    if (!e.splitAmong.length || e.amount <= 0) continue;
    add(e.paidBy, e.amount);
    const share = e.amount / e.splitAmong.length;
    for (const u of e.splitAmong) add(u, -share);
  }
  for (const s of g.settled) {
    add(s.from, s.amount);
    add(s.to, -s.amount);
  }
  for (const k of Object.keys(b)) b[k] = round2(b[k]);
  return b;
}

export function settleUp(bal: Record<string, number>): Transfer[] {
  const debtors = Object.entries(bal).filter(([, v]) => v < -SETTLE_EPSILON).map(([id, v]) => ({ id, v: -v }));
  const creditors = Object.entries(bal).filter(([, v]) => v > SETTLE_EPSILON).map(([id, v]) => ({ id, v }));
  const out: Transfer[] = [];
  // Greedy: always match the largest remaining debt with the largest remaining credit.
  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.v - a.v);
    creditors.sort((a, b) => b.v - a.v);
    const d = debtors[0];
    const c = creditors[0];
    const amount = round2(Math.min(d.v, c.v));
    if (amount > SETTLE_EPSILON) out.push({ from: d.id, to: c.id, amount });
    d.v = round2(d.v - amount);
    c.v = round2(c.v - amount);
    if (d.v <= SETTLE_EPSILON) debtors.shift();
    if (c.v <= SETTLE_EPSILON) creditors.shift();
  }
  return out;
}

export type GroupMoney = {
  joined: string[];
  /** Agreed budget per person × joined members. */
  budgetTotal: number;
  spent: number;
  remaining: number;
  kitty: number;
  balances: Record<string, number>;
  transfers: Transfer[];
  /** What each person's share of all expenses is (their personal cost). */
  shareOf: Record<string, number>;
};

export function groupMoney(g: Group): GroupMoney {
  const joined = g.members.filter((m) => m.status === "joined").map((m) => m.userId);
  const spent = round2(g.expenses.reduce((a, e) => a + e.amount, 0));
  const budgetTotal = round2(g.budgetPerPerson * joined.length);
  const bal = balances(g);
  const shareOf: Record<string, number> = {};
  for (const e of g.expenses) {
    if (!e.splitAmong.length) continue;
    for (const u of e.splitAmong) shareOf[u] = round2((shareOf[u] ?? 0) + e.amount / e.splitAmong.length);
  }
  const kitty = round2(Object.entries(g.contributions).filter(([id]) => g.members.some((m) => m.userId === id)).reduce((a, [, v]) => a + v, 0));
  return { joined, budgetTotal, spent, remaining: round2(budgetTotal - spent), kitty, balances: bal, transfers: settleUp(bal), shareOf };
}
