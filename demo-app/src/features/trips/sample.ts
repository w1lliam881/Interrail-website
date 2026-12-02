import type { Locale } from "@/i18n/provider";
import { sv } from "@/i18n/sv";
import { en } from "@/i18n/en";
import { tripActions } from "./store";

/** Sample route used on the landing page and as an optional starting point in the planner. */
export const sampleRoute = {
  originId: "stockholm",
  stops: [
    { destinationId: "copenhagen", nights: 2 },
    { destinationId: "berlin", nights: 3 },
    { destinationId: "prague", nights: 3 },
    { destinationId: "vienna", nights: 2 },
    { destinationId: "ljubljana", nights: 2 },
    { destinationId: "venice", nights: 3 },
  ],
};

function nextSummerStart() {
  const now = new Date();
  const year = now.getMonth() > 5 ? now.getFullYear() + 1 : now.getFullYear();
  return `${year}-06-28`;
}

export function createSampleTrip(locale: Locale) {
  const t = tripActions.create({
    name: (locale === "sv" ? sv : en).sampleTripName,
    startDate: nextSummerStart(),
    originId: sampleRoute.originId,
    budget: locale === "sv" ? 14000 : 1300,
    currency: locale === "sv" ? "SEK" : "EUR",
    preferences: ["city", "culture", "food"],
  }, { isSample: true });
  for (const s of sampleRoute.stops) tripActions.addStop(t.id, s.destinationId, s.nights);
  return t.id;
}
