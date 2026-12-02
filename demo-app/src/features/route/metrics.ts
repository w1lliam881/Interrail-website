import { getLeg, meanMinutes, type Leg } from "./rail-provider";

export type RouteMetrics = {
  legs: Leg[];
  total: [number, number];
  longest: Leg | null;
  longDays: number; // legs typically over 6 h that aren't night trains
  transfers: number;
  reservations: number;
  rough: number;
};


export function evaluate(ids: string[]): RouteMetrics {
  const legs: Leg[] = [];
  for (let i = 1; i < ids.length; i++) legs.push(getLeg(ids[i - 1], ids[i]));
  return {
    legs,
    total: [legs.reduce((s, l) => s + l.minutes[0], 0), legs.reduce((s, l) => s + l.minutes[1], 0)],
    longest: legs.reduce<Leg | null>((m, l) => (!m || meanMinutes(l) > meanMinutes(m) ? l : m), null),
    longDays: legs.filter((l) => meanMinutes(l) > 360 && !l.night).length,
    transfers: legs.reduce((s, l) => s + l.transfers, 0),
    reservations: legs.filter((l) => l.reservation === "required").length,
    rough: legs.filter((l) => l.kind === "rough").length,
  };
}

