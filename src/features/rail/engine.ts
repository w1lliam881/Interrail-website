/** Facade kept for existing imports – the engine lives in src/features/route/. */
export { getLeg, meanMinutes, inNetwork, type Leg } from "@/features/route/rail-provider";
export { evaluate, type RouteMetrics } from "@/features/route/metrics";
export { optimiseOrder, type Strategy } from "@/features/route/optimizer";
export { proposals, type Proposal } from "@/features/route/proposals";
