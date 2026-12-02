import { evaluate, type RouteMetrics } from "./metrics";
import { optimiseOrder, type Strategy } from "./optimizer";

export type Proposal = { strategy: Strategy | "current"; order: number[]; metrics: RouteMetrics };

/** The current order plus distinct optimised alternatives. Never applies anything by itself. */
export function proposals(origin: string, stops: string[], roundTrip = false): Proposal[] {
  const ids = (o: number[]) => [origin, ...o.map((i) => stops[i]), ...(roundTrip ? [origin] : [])];
  const current = stops.map((_, i) => i);
  const out: Proposal[] = [{ strategy: "current", order: current, metrics: evaluate(ids(current)) }];
  for (const s of ["balanced", "fastest", "relaxed"] as Strategy[]) {
    const o = optimiseOrder(origin, stops, s, roundTrip);
    if (out.some((p) => p.order.join() === o.join())) continue;
    out.push({ strategy: s, order: o, metrics: evaluate(ids(o)) });
  }
  return out;
}
