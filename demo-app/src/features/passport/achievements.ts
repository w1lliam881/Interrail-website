/**
 * Travel passport & achievements – derived from the visitor's trips and activity (nothing stored separately).
 * A trip counts as travelled when it is completed (its end date has passed).
 */
import type { L10n } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import type { Trip } from "@/features/trips/schema";
import { tripStatus } from "@/features/trips/export";
import type { AchievementId } from "@/features/demo/types";
import type { DemoState } from "@/features/demo/store";

export type Achievement = { id: AchievementId; title: L10n; body: L10n; icon: "train" | "globe" | "moon" | "gem" | "mountain" | "city" | "users" | "pen" | "sunrise" | "leaf" };

export const achievements: Achievement[] = [
  { id: "first-interrail", icon: "train", title: { sv: "Första Interrail-resan", en: "First Interrail Journey" }, body: { sv: "Genomför din första resa med tåg genom Europa.", en: "Complete your first rail journey across Europe." } },
  { id: "five-countries", icon: "globe", title: { sv: "Fem länder", en: "Five Countries Visited" }, body: { sv: "Besök fem länder med tåg.", en: "Visit five countries by train." } },
  { id: "night-train", icon: "moon", title: { sv: "Nattågsresenär", en: "Night Train Explorer" }, body: { sv: "Sov dig fram till nästa land på ett nattåg.", en: "Sleep your way into a new country on a night train." } },
  { id: "gem-hunter", icon: "gem", title: { sv: "Pärljägare", en: "Hidden Gem Hunter" }, body: { sv: "Spara eller planera in tre Hidden Gems.", en: "Save or plan three Hidden Gems." } },
  { id: "alpine", icon: "mountain", title: { sv: "Alpresenär", en: "Alpine Explorer" }, body: { sv: "Res genom Alperna – Schweiz, Österrike eller alpina Italien/Frankrike.", en: "Travel through the Alps – Switzerland, Austria or Alpine Italy/France." } },
  { id: "ten-cities", icon: "city", title: { sv: "Tio städer med tåg", en: "Ten Cities by Train" }, body: { sv: "Bo i tio olika städer under dina tågresor.", en: "Stay in ten different places on your rail trips." } },
  { id: "group-planner", icon: "users", title: { sv: "Gruppens planerare", en: "Group Planner" }, body: { sv: "Planera en resa tillsammans med vänner.", en: "Plan a trip together with friends." } },
  { id: "storyteller", icon: "pen", title: { sv: "Berättare", en: "Storyteller" }, body: { sv: "Skriv tre minnen i resedagboken.", en: "Write three memories in your trip journal." } },
  { id: "early-bird", icon: "sunrise", title: { sv: "Morgonpigg", en: "Early Bird" }, body: { sv: "Ta ett tåg före klockan sju.", en: "Catch a train before 7 am." } },
  { id: "slow-traveller", icon: "leaf", title: { sv: "Långsam resenär", en: "Slow Traveller" }, body: { sv: "Stanna minst tre nätter på ett ställe.", en: "Stay at least three nights in one place." } },
];

const ALPINE_CC = new Set(["CH", "AT", "LI"]);
const ALPINE_EXTRA = new Set(["chamonix", "bolzano", "merano", "trento", "innsbruck", "garmisch", "berchtesgaden", "annecy", "bled", "st-moritz", "zermatt", "interlaken", "lauterbrunnen"]);

export type PassportStats = {
  travelled: Trip[];
  countries: string[]; // cc
  cities: string[]; // destination ids
  journeys: number; // rail legs travelled
  nights: number;
  km: number;
  stamps: { destinationId: string; cc: string; date: string; tripId: string }[];
  memories: number;
};

export function passportStats(trips: Trip[]): PassportStats {
  const travelled = trips.filter((t) => tripStatus(t) === "completed").sort((a, b) => a.startDate.localeCompare(b.startDate));
  const countries = new Set<string>();
  const cities = new Set<string>();
  const stamps: PassportStats["stamps"] = [];
  let journeys = 0, nights = 0, km = 0, memories = 0;
  for (const t of travelled) {
    let date = t.startDate;
    let prev = destinationById[t.originId];
    for (const s of t.stops) {
      const d = destinationById[s.destinationId];
      if (!d) continue;
      countries.add(d.cc);
      cities.add(d.id);
      stamps.push({ destinationId: d.id, cc: d.cc, date, tripId: t.id });
      journeys++;
      nights += s.nights;
      if (prev) km += Math.hypot((d.lat - prev.lat) * 111, (d.lon - prev.lon) * 111 * Math.cos((d.lat * Math.PI) / 180));
      prev = d;
      const x = new Date(date + "T12:00:00Z");
      x.setUTCDate(x.getUTCDate() + s.nights);
      date = x.toISOString().slice(0, 10);
    }
    memories += t.journal.length;
  }
  return { travelled, countries: [...countries], cities: [...cities], journeys, nights, km: Math.round(km), stamps, memories };
}

/** Which achievements the visitor has earned, with progress for the rest. */
export function myAchievements(trips: Trip[], state: Pick<DemoState, "saved">): { id: AchievementId; earned: boolean; progress: number; goal: number }[] {
  const p = passportStats(trips);
  const all = trips;
  const gemsCount = new Set([
    ...state.saved.filter((s) => s.key.startsWith("gem:")).map((s) => s.key),
    ...all.flatMap((t) => t.activities.filter((a) => a.source === "gem").map((a) => `gem:${a.refId}`)),
  ]).size;
  const night = p.travelled.some((t) => t.bookings.some((b) => /night|natt|nightjet|couchette|liggvagn/i.test(b.title + b.provider)) || t.trainDetails.some((d) => /nightjet|night/i.test(d.operator)));
  const alpine = p.cities.some((c) => ALPINE_CC.has(destinationById[c]?.cc ?? "") || ALPINE_EXTRA.has(c));
  const early = p.travelled.some((t) => t.trainDetails.some((d) => d.departs && d.departs < "07:00"));
  const slow = p.travelled.some((t) => t.stops.some((s) => s.nights >= 3));
  const group = all.some((t) => t.group && t.group.members.filter((m) => m.status === "joined").length > 1);
  const v = (id: AchievementId, progress: number, goal: number) => ({ id, earned: progress >= goal, progress: Math.min(progress, goal), goal });
  return [
    v("first-interrail", p.travelled.length, 1),
    v("five-countries", p.countries.length, 5),
    v("night-train", night ? 1 : 0, 1),
    v("gem-hunter", gemsCount, 3),
    v("alpine", alpine ? 1 : 0, 1),
    v("ten-cities", p.cities.length, 10),
    v("group-planner", group ? 1 : 0, 1),
    v("storyteller", p.memories, 3),
    v("early-bird", early ? 1 : 0, 1),
    v("slow-traveller", slow ? 1 : 0, 1),
  ];
}
