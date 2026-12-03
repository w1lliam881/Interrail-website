/** RouteOptimizer – orders a fixed set of stops (exact up to 10 stops, heuristic beyond). */
import { getLeg, meanMinutes } from "./rail-provider";

export type Strategy = "balanced" | "fastest" | "relaxed";

function legCost(from: string, to: string, s: Strategy) {
  const l = getLeg(from, to);
  const m = meanMinutes(l) + l.transfers * 30 + (l.kind === "rough" ? 120 : 0);
  if (s === "fastest") return m;
  const limit = s === "relaxed" ? 300 : 360;
  const k = s === "relaxed" ? 2 : 0.75;
  return m + Math.max(0, m - limit) * k;
}

/**
 * Best order of `stops` (ids) starting from `origin`. With `roundTrip`, the journey home to `origin` is part of
 * the cost (a closed tour); otherwise the route ends anywhere. Returns a permutation of stop indices.
 */
export function optimiseOrder(origin: string, stops: string[], s: Strategy, roundTrip = false, endAt?: string): number[] {
  const n = stops.length;
  if (n <= 1) return stops.map((_, i) => i);
  const c = (a: number, b: number) => legCost(a < 0 ? origin : stops[a], stops[b], s);
  // The route must finish at `endAt` (one-way to a chosen city) or back at the origin (round trip).
  const finish = endAt ?? (roundTrip ? origin : null);
  const home = (j: number) => (finish && stops[j] !== finish ? legCost(stops[j], finish, s) : 0);
  if (n <= 10) {
    const full = (1 << n) - 1;
    const dp = new Float64Array((1 << n) * n).fill(Infinity);
    const par = new Int8Array((1 << n) * n).fill(-1);
    for (let j = 0; j < n; j++) dp[(1 << j) * n + j] = c(-1, j);
    for (let mask = 1; mask <= full; mask++)
      for (let j = 0; j < n; j++) {
        const cur = dp[mask * n + j];
        if (!(mask & (1 << j)) || cur === Infinity) continue;
        for (let k = 0; k < n; k++) {
          if (mask & (1 << k)) continue;
          const nm = mask | (1 << k), v = cur + c(j, k);
          if (v < dp[nm * n + k]) (dp[nm * n + k] = v), (par[nm * n + k] = j);
        }
      }
    let last = 0;
    for (let j = 1; j < n; j++) if (dp[full * n + j] + home(j) < dp[full * n + last] + home(last)) last = j;
    const order: number[] = [];
    for (let mask = full, j = last; j !== -1; ) {
      order.unshift(j);
      const p = par[mask * n + j];
      mask &= ~(1 << j);
      j = p;
    }
    return order;
  }
  // Larger trips: nearest neighbour, then 2-opt improvement.
  const left = new Set(stops.map((_, i) => i));
  const order: number[] = [];
  let at = -1;
  while (left.size) {
    let best = -1, bv = Infinity;
    for (const k of left) { const v = c(at, k); if (v < bv) (bv = v), (best = k); }
    order.push(best); left.delete(best); at = best;
  }
  const total = (o: number[]) => o.reduce((s2, k, i) => s2 + c(i ? o[i - 1] : -1, k), 0) + home(o[o.length - 1]);
  for (let improved = true; improved; ) {
    improved = false;
    for (let i = 0; i < n - 1; i++)
      for (let k = i + 1; k < n; k++) {
        const cand = [...order.slice(0, i), ...order.slice(i, k + 1).reverse(), ...order.slice(k + 1)];
        if (total(cand) + 1e-6 < total(order)) { order.splice(0, n, ...cand); improved = true; }
      }
  }
  return order;
}

