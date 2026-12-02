/**
 * Interrail Global Pass types (structure only – no prices, which change and must be checked on interrail.eu).
 * flexi: a number of travel days within a validity window. continuous: unlimited travel for a period.
 * Conditions (e.g. journeys in your country of residence, seat reservations) must be checked officially.
 */
export type PassOption = { id: string; kind: "flexi" | "continuous"; travelDays?: number; windowDays: number; months?: number; days?: number };

export const passOptions: PassOption[] = [
  { id: "flexi-4-1m", kind: "flexi", travelDays: 4, windowDays: 31, months: 1 },
  { id: "flexi-5-1m", kind: "flexi", travelDays: 5, windowDays: 31, months: 1 },
  { id: "flexi-7-1m", kind: "flexi", travelDays: 7, windowDays: 31, months: 1 },
  { id: "flexi-10-2m", kind: "flexi", travelDays: 10, windowDays: 61, months: 2 },
  { id: "flexi-15-2m", kind: "flexi", travelDays: 15, windowDays: 61, months: 2 },
  { id: "cont-15d", kind: "continuous", windowDays: 15, days: 15 },
  { id: "cont-22d", kind: "continuous", windowDays: 22, days: 22 },
  { id: "cont-1m", kind: "continuous", windowDays: 31, months: 1 },
  { id: "cont-2m", kind: "continuous", windowDays: 61, months: 2 },
  { id: "cont-3m", kind: "continuous", windowDays: 92, months: 3 },
];

export const passById = Object.fromEntries(passOptions.map((p) => [p.id, p])) as Record<string, PassOption>;

export type PassSuggestion = { option: PassOption; fit: "best" | "flexible" | "freedom" };

/**
 * Suggests up to three passes for a trip: the smallest flexi pass that covers the travel days and trip length,
 * the next one up for flexibility, and the shortest continuous pass that covers the whole trip.
 */
export function suggestPasses(travelDays: number, tripDays: number): PassSuggestion[] {
  if (travelDays <= 0) return [];
  const flexi = passOptions.filter((p) => p.kind === "flexi" && p.travelDays! >= travelDays && p.windowDays >= tripDays);
  const cont = passOptions.find((p) => p.kind === "continuous" && p.windowDays >= tripDays);
  const out: PassSuggestion[] = [];
  if (flexi[0]) out.push({ option: flexi[0], fit: "best" });
  if (flexi[1]) out.push({ option: flexi[1], fit: "flexible" });
  if (cont) out.push({ option: cont, fit: out.length ? "freedom" : "best" });
  return out;
}
