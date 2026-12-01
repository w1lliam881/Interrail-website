/**
 * Travel Hub demo catalogue – stays, activities, train offers and Interrail Pass options.
 *
 * EVERYTHING here is fictional demo data, generated deterministically from the destination id (seeded
 * pseudo-random, never Math.random at render) so the same place always shows the same offers.
 * - Names of stays and providers are invented. Prices are fictional demo prices (labelled in the UI).
 * - Train journeys use the curated rail network's INDICATIVE durations (features/rail); departure times are
 *   EXAMPLE times for the demo, never a timetable.
 * Nothing can be booked or paid – the Hub's booking flow only writes a labelled demo booking into a trip.
 */
import type { L10n } from "@/i18n/copy";
import { destinationById, type Destination, type Region } from "@/features/destinations/data";
import { gems } from "@/features/demo/content/gems";
import type { Gem } from "@/features/demo/types";
import { getLeg, type Leg } from "@/features/rail/engine";
import { edges, neighbours } from "@/features/rail/network";
import { passOptions, type PassOption } from "@/features/pass/catalog";
import { haversineKm } from "@/features/route/distance";

// ── Seeded randomness ───────────────────────────────────────────────────
export function hashString(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
/** mulberry32 – small deterministic PRNG. */
export function seeded(seed: string) {
  let a = hashString(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, list: readonly T[]) => list[Math.floor(r() * list.length)];
const between = (r: () => number, a: number, b: number) => a + r() * (b - a);

// ── Money (demo) ────────────────────────────────────────────────────────
/** Fixed demo conversion rates from EUR – only for showing fictional demo prices in the trip's currency. */
const DEMO_RATES: Record<string, number> = { EUR: 1, SEK: 11.5, NOK: 11.7, DKK: 7.46, GBP: 0.85, USD: 1.08 };
export function demoPrice(eur: number, currency: string) {
  const v = eur * (DEMO_RATES[currency] ?? 1);
  return currency === "SEK" || currency === "NOK" || currency === "DKK" ? Math.round(v / 10) * 10 : Math.round(v);
}

/** Price level per region (1 = central European average). Demo only. */
const REGION_LEVEL: Record<Region, number> = { scandinavia: 1.35, alps: 1.4, western: 1.2, central: 1.0, southern: 1.05, eastern: 0.72, balkans: 0.65, custom: 1 };
export const priceLevel = (d: Destination) => REGION_LEVEL[d.region] * (d.population && d.population > 1_000_000 ? 1.12 : d.population && d.population < 30_000 ? 0.92 : 1);

// ── Stays ───────────────────────────────────────────────────────────────
export type StayType = "hotel" | "hostel" | "apartment" | "guesthouse";
export type Amenity = "wifi" | "breakfast" | "kitchen" | "laundry" | "lockers" | "aircon" | "view" | "bar" | "family" | "quiet" | "bike" | "sauna";

export type StayOffer = {
  id: string; // "<destinationId>.s<n>"
  destinationId: string;
  type: StayType;
  name: string;
  area: L10n;
  rating: number; // 7.6–9.6 (demo)
  reviews: number;
  /** Per night, per room (hostel: per bed), EUR – fictional demo price. */
  nightEur: number;
  amenities: Amenity[];
  photo: string;
  blurb: L10n;
  rooms: { id: string; name: L10n; factor: number; perPerson: boolean; sleeps: number }[];
};

const NAMES: Record<StayType, string[]> = {
  hotel: ["Hotel Lumen", "Hotel Meridian", "The Signal House", "Hotel Perron", "Hotel Rosenhof", "Hotel Voyageur", "Hotel Belvista", "The Timetable Hotel", "Hotel Aurelia", "Hotel Linden"],
  hostel: ["Rail & Bunk", "Backpack Junction", "Hostel Compass", "Wanderbunk", "Platform Hostel", "The Couchette", "Hostel Kompas"],
  apartment: ["Loft on the Square", "Studio Belvedere", "Canal Rooms", "The Old Bakery Flats", "Courtyard Studios", "Atelier Apartments"],
  guesthouse: ["Pension Ida", "Guesthouse Mira", "Casa Olmo", "Villa Linden", "Haus Edelweiss", "Gästhaus am Markt", "Maison Clément"],
};
const AREAS: L10n[] = [
  { sv: "Gamla stan", en: "Old town" },
  { sv: "Nära centralstationen", en: "Near the main station" },
  { sv: "Vid vattnet", en: "By the water" },
  { sv: "Marknadskvarteren", en: "Market quarter" },
  { sv: "Lugnt bostadsområde", en: "Quiet residential area" },
  { sv: "Konstnärskvarteren", en: "Artists' quarter" },
  { sv: "Uppe på höjden, med utsikt", en: "Up the hill, with a view" },
];
const BLURBS: Record<StayType, L10n[]> = {
  hotel: [
    { sv: "Ljusa rum, bra sängar och frukost som serveras tills sena tåg hunnit fram.", en: "Bright rooms, good beds and a breakfast that runs late enough for slow trains." },
    { sv: "Ett klassiskt stadshotell med hiss, bar och personal som vet vilka bussar som går.", en: "A classic town hotel with a lift, a bar and staff who know which buses run." },
  ],
  hostel: [
    { sv: "Sociala gemensamma ytor, låsbara skåp och ett kök där alla lagar pasta.", en: "Social common rooms, lockers and a kitchen where everyone cooks pasta." },
    { sv: "Rent, enkelt och nära stationen – perfekt mellan två tåg.", en: "Clean, simple and close to the station – perfect between two trains." },
  ],
  apartment: [
    { sv: "Egen lägenhet med kök – handla på marknaden och ät hemma.", en: "Your own flat with a kitchen – shop at the market and eat in." },
    { sv: "Högt i tak, stora fönster och plats att packa upp för några nätter.", en: "High ceilings, big windows and room to unpack for a few nights." },
  ],
  guesthouse: [
    { sv: "Familjedrivet pensionat med hemlagad frukost och personliga tips.", en: "Family-run guesthouse with a home-made breakfast and personal tips." },
    { sv: "Några få rum, ett lugnt gårdshus och värdar som pratar gärna.", en: "A handful of rooms, a quiet courtyard and hosts who like to talk." },
  ],
};
const AMENITIES: Record<StayType, Amenity[]> = {
  hotel: ["wifi", "breakfast", "aircon", "bar", "view", "family", "sauna"],
  hostel: ["wifi", "lockers", "kitchen", "laundry", "bar", "bike"],
  apartment: ["wifi", "kitchen", "laundry", "family", "quiet", "view"],
  guesthouse: ["wifi", "breakfast", "quiet", "bike", "view"],
};
const BASE_NIGHT: Record<StayType, [number, number]> = { hotel: [95, 185], hostel: [24, 42], apartment: [85, 150], guesthouse: [65, 110] };
const ROOMS: Record<StayType, StayOffer["rooms"]> = {
  hotel: [
    { id: "std", name: { sv: "Standard dubbelrum", en: "Standard double room" }, factor: 1, perPerson: false, sleeps: 2 },
    { id: "sup", name: { sv: "Superior med utsikt", en: "Superior with a view" }, factor: 1.35, perPerson: false, sleeps: 2 },
    { id: "fam", name: { sv: "Familjerum (4 pers.)", en: "Family room (sleeps 4)" }, factor: 1.7, perPerson: false, sleeps: 4 },
  ],
  hostel: [
    { id: "dorm", name: { sv: "Bädd i 6-bäddssal", en: "Bed in a 6-bed dorm" }, factor: 1, perPerson: true, sleeps: 1 },
    { id: "dorm4", name: { sv: "Bädd i 4-bäddssal", en: "Bed in a 4-bed dorm" }, factor: 1.25, perPerson: true, sleeps: 1 },
    { id: "priv", name: { sv: "Privat dubbelrum", en: "Private double room" }, factor: 2.6, perPerson: false, sleeps: 2 },
  ],
  apartment: [
    { id: "studio", name: { sv: "Studio (2 pers.)", en: "Studio (sleeps 2)" }, factor: 1, perPerson: false, sleeps: 2 },
    { id: "one", name: { sv: "Lägenhet med ett sovrum (4 pers.)", en: "One-bedroom flat (sleeps 4)" }, factor: 1.4, perPerson: false, sleeps: 4 },
  ],
  guesthouse: [
    { id: "dbl", name: { sv: "Dubbelrum med frukost", en: "Double room with breakfast" }, factor: 1, perPerson: false, sleeps: 2 },
    { id: "sgl", name: { sv: "Enkelrum med frukost", en: "Single room with breakfast" }, factor: 0.75, perPerson: false, sleeps: 1 },
  ],
};

const stayCache = new Map<string, StayOffer[]>();
export function staysFor(destinationId: string): StayOffer[] {
  const hit = stayCache.get(destinationId);
  if (hit) return hit;
  const d = destinationById[destinationId];
  if (!d) return [];
  const r = seeded(`stays:${destinationId}`);
  const types: StayType[] = ["hotel", "hostel", "apartment", "guesthouse", "hotel", pick(r, ["hostel", "apartment", "guesthouse"] as StayType[])];
  const used = new Set<string>();
  const out = types.map((type, i) => {
    let name = pick(r, NAMES[type]);
    for (let k = 0; used.has(name) && k < 8; k++) name = pick(r, NAMES[type]);
    used.add(name);
    const [lo, hi] = BASE_NIGHT[type];
    const amen = AMENITIES[type].filter(() => r() > 0.35);
    if (!amen.includes("wifi")) amen.unshift("wifi");
    return {
      id: `${destinationId}.s${i + 1}`,
      destinationId,
      type,
      name,
      area: pick(r, AREAS),
      rating: Math.round(between(r, 7.6, 9.6) * 10) / 10,
      reviews: Math.round(between(r, 40, 1800)),
      nightEur: Math.round(between(r, lo, hi) * priceLevel(d)),
      amenities: amen.slice(0, 5),
      photo: destinationId,
      blurb: pick(r, BLURBS[type]),
      rooms: ROOMS[type],
    } satisfies StayOffer;
  });
  stayCache.set(destinationId, out);
  return out;
}

// ── Activities ──────────────────────────────────────────────────────────
export type ActivityCategory = "tour" | "museum" | "excursion" | "nature" | "food" | "local";
export type ActivityOffer = {
  id: string; // "<destinationId>.<key>"
  destinationId: string;
  category: ActivityCategory;
  title: L10n;
  body: L10n;
  provider: string;
  hours: number;
  /** Per person, EUR – fictional demo price (0 = free, booking only reserves a spot). */
  priceEur: number;
  slots: string[];
  rating: number;
  photo: string;
  gemId?: string;
};

const PROVIDERS = ["Local Walks", "Station Square Tours", "Slow City Guides", "Rail & Ramble", "Open Doors Collective", "Market Table"];

function gemCategory(g: Gem): ActivityCategory {
  if (g.category === "food" || g.category === "cafe") return "food";
  if (g.category === "culture" || g.category === "village") return "local";
  if (g.category === "experience" || g.category === "rail") return "excursion";
  return "nature";
}

const actCache = new Map<string, ActivityOffer[]>();
export function activitiesFor(destinationId: string): ActivityOffer[] {
  const hit = actCache.get(destinationId);
  if (hit) return hit;
  const d = destinationById[destinationId];
  if (!d) return [];
  const r = seeded(`acts:${destinationId}`);
  const n = d.name;
  const lvl = priceLevel(d);
  const prov = () => `${pick(r, PROVIDERS)}`;
  const near = neighbours(destinationId).filter((x) => x.edge.minutes[0] <= 120)[0];
  const nearD = near ? destinationById[near.id] : null;
  const tags = new Set(d.tags);
  const nature: Pick<ActivityOffer, "title" | "body"> = tags.has("mountains")
    ? { title: { sv: "Halvdagsvandring i bergen", en: "Half-day mountain hike" }, body: { sv: `Guidad vandring från ${n.sv} med lokal guide – lagom tempo, matsäck ingår.`, en: `Guided hike from ${n.en} with a local guide – easy pace, packed lunch included.` } }
    : tags.has("coast")
      ? { title: { sv: "Kajak längs kusten", en: "Sea-kayak along the coast" }, body: { sv: `Paddla längs kusten utanför ${n.sv}. Nybörjarvänligt, utrustning ingår.`, en: `Paddle the coast outside ${n.en}. Beginner-friendly, kit included.` } }
      : { title: { sv: "Cykeltur genom parker och längs vattnet", en: "Bike tour through parks and along the water" }, body: { sv: `Tre timmar i lugnt tempo genom ${n.sv}s gröna sidor. Cykel och hjälm ingår.`, en: `Three easy hours through ${n.en}'s green side. Bike and helmet included.` } };

  const base: Omit<ActivityOffer, "id" | "destinationId" | "rating" | "photo">[] = [
    { category: "tour", title: { sv: `Guidad stadsvandring i ${n.sv}`, en: `Guided walking tour of ${n.en}` }, body: { sv: "Två timmar genom de gamla kvarteren med en lokal guide – historia, gårdar och bästa kaffet.", en: "Two hours through the old quarters with a local guide – history, courtyards and the best coffee." }, provider: prov(), hours: 2, priceEur: Math.round(18 * lvl), slots: ["10:00", "14:00", "17:30"] },
    { category: "museum", title: { sv: `Museikort ${n.sv} (48 h)`, en: `${n.en} museum card (48 h)` }, body: { sv: "Fri entré till stadens större museer i två dygn. Hämtas med QR-kod.", en: "Free entry to the town's main museums for two days. Collected with a QR code." }, provider: `${n.en} Museums`, hours: 48, priceEur: Math.round(32 * lvl), slots: ["09:00"] },
    ...(nearD
      ? [{ category: "excursion" as const, title: { sv: `Dagsutflykt med tåg till ${nearD.name.sv}`, en: `Day trip by train to ${nearD.name.en}` }, body: { sv: `Guidad dagstur – tåget ut på morgonen (ca ${Math.round(near!.edge.minutes[0] / 60 * 10) / 10} h, indikativ restid), lunch och vandring på plats.`, en: `Guided day out – morning train (about ${Math.round(near!.edge.minutes[0] / 60 * 10) / 10} h, indicative), lunch and a walk there.` }, provider: prov(), hours: 8, priceEur: Math.round(58 * lvl), slots: ["08:15"] }]
      : []),
    { category: "nature", ...nature, provider: prov(), hours: 4, priceEur: Math.round(45 * lvl), slots: ["09:00", "13:30"] },
    { category: "food", title: { sv: "Matvandring: lokala specialiteter", en: "Food walk: local specialities" }, body: { sv: "Sex smakstopp på marknader, bagerier och små barer. Kom hungrig.", en: "Six tasting stops at markets, bakeries and small bars. Come hungry." }, provider: prov(), hours: 3, priceEur: Math.round(55 * lvl), slots: ["11:00", "17:00"] },
    { category: "food", title: { sv: "Bord på en lokal kvarterskrog", en: "Table at a local neighbourhood restaurant" }, body: { sv: "Demobokning av ett bord – du betalar maten på plats. Säsongsmeny, lokala viner.", en: "Demo table reservation – you pay for food on site. Seasonal menu, local wines." }, provider: pick(r, ["Osteria del Binario", "Bistro Perron", "Kvarterskrogen", "Taverna Stazione", "Gasthaus Zum Zug"]), hours: 2, priceEur: 0, slots: ["18:30", "19:30", "20:30"] },
    { category: "local", title: { sv: "Matlagningskurs hos en lokal värd", en: "Cooking class with a local host" }, body: { sv: "Laga två regionala rätter tillsammans och ät vid samma bord. Vegetariskt finns.", en: "Cook two regional dishes together and eat at the same table. Vegetarian available." }, provider: prov(), hours: 3, priceEur: Math.round(68 * lvl), slots: ["16:00"] },
  ];
  const out: ActivityOffer[] = base.map((a, i) => ({
    ...a,
    id: `${destinationId}.${a.category}${i}`,
    destinationId,
    rating: Math.round(between(r, 8.4, 9.8) * 10) / 10,
    photo: destinationId,
  }));
  for (const g of gems.filter((x) => x.destinationId === destinationId)) {
    out.push({
      id: `${destinationId}.gem-${g.id}`,
      destinationId,
      category: gemCategory(g),
      title: g.name,
      body: g.description,
      provider: "Hidden Gem (On The Rail)",
      hours: g.hours,
      priceEur: g.budget === 1 ? Math.round(12 * lvl) : g.budget === 2 ? Math.round(30 * lvl) : Math.round(65 * lvl),
      slots: ["09:00", "13:00"],
      rating: Math.round(between(r, 9.0, 9.9) * 10) / 10,
      photo: g.photo,
      gemId: g.id,
    });
  }
  actCache.set(destinationId, out);
  return out;
}

// ── Trains ──────────────────────────────────────────────────────────────
const OPERATOR: Record<string, string> = {
  SE: "SJ", DK: "DSB", NO: "Vy", FI: "VR", DE: "DB", AT: "ÖBB", CH: "SBB", IT: "Trenitalia", FR: "SNCF", ES: "Renfe", PT: "CP", NL: "NS", BE: "SNCB",
  LU: "CFL", CZ: "ČD", PL: "PKP Intercity", HU: "MÁV", SK: "ZSSK", SI: "SŽ", HR: "HŽPP", RS: "Srbija Voz", BA: "ŽFBH", BG: "BDŽ", RO: "CFR", GR: "Hellenic Train",
  TR: "TCDD", GB: "National Rail", IE: "Iarnród Éireann", EE: "Elron", LV: "Pasažieru vilciens", LT: "LTG Link", MK: "MŽ",
};
const PREFIX: Record<string, string> = { SE: "SJ", DE: "ICE", AT: "RJ", CH: "IC", IT: "FR", FR: "TGV", ES: "AVE", PT: "AP", NL: "IC", DK: "IC", NO: "R", CZ: "EC", PL: "IC", HU: "IC" };

export type Departure = { id: string; departs: string; arrives: string; minutes: number; nextDay: boolean; train: string; operator: string; night: boolean; transfers: number };
export type TrainOffer = {
  id: string; // "<from>.<to>"
  fromId: string;
  toId: string;
  leg: Leg;
  km: number;
  departures: Departure[];
  /** EUR per person, second class – fictional demo price without a pass. */
  ticketEur: number;
  /** EUR per person – fictional demo reservation fee (pass holders pay only this). */
  reservationEur: number;
  nightSupplementEur: number;
};

const hhmm = (min: number) => `${String(Math.floor((min % 1440) / 60)).padStart(2, "0")}:${String(Math.round(min % 60)).padStart(2, "0")}`;

export function trainOffer(fromId: string, toId: string, date = ""): TrainOffer | null {
  const a = destinationById[fromId], b = destinationById[toId];
  if (!a || !b || fromId === toId) return null;
  const leg = getLeg(fromId, toId);
  const km = Math.round(haversineKm(a, b) * 1.25);
  const r = seeded(`train:${fromId}>${toId}:${date}`);
  const op = OPERATOR[a.cc] ?? "Rail";
  const prefix = PREFIX[a.cc] ?? "IC";
  const mean = (leg.minutes[0] + leg.minutes[1]) / 2;
  const count = mean > 600 ? 2 : mean > 360 ? 3 : mean > 180 ? 5 : 7;
  const first = Math.round(between(r, 5.6, 7.9) * 60);
  const lastStart = Math.min(20 * 60, 23.5 * 60 - mean);
  const step = count > 1 ? Math.max(45, (lastStart - first) / (count - 1)) : 0;
  const deps: Departure[] = [];
  for (let i = 0; i < count; i++) {
    const dep = Math.round((first + i * step + between(r, -12, 12)) / 5) * 5;
    if (dep > 22 * 60) break;
    const dur = Math.round(between(r, leg.minutes[0], leg.minutes[1]) / 5) * 5;
    deps.push({
      id: `d${i}`,
      departs: hhmm(dep),
      arrives: hhmm(dep + dur),
      minutes: dur,
      nextDay: dep + dur >= 1440,
      train: `${leg.transfers > 0 ? "IC" : prefix} ${Math.round(between(r, 100, 990))}`,
      operator: op,
      night: false,
      transfers: leg.transfers,
    });
  }
  if (leg.night) {
    const dep = Math.round(between(r, 20.2, 22.4) * 12) * 5;
    const dur = Math.max(leg.minutes[1] + 120, 600);
    deps.push({ id: "night", departs: hhmm(dep), arrives: hhmm(dep + dur), minutes: dur, nextDay: true, train: `NJ ${Math.round(between(r, 200, 499))}`, operator: a.cc === "AT" || a.cc === "DE" ? "ÖBB Nightjet" : op, night: true, transfers: 0 });
  }
  const regionRate = (priceLevel(a) + priceLevel(b)) / 2;
  const ticketEur = Math.max(9, Math.round(km * 0.11 * regionRate));
  const reservationEur = leg.reservation === "required" ? Math.round(between(r, 10, 26)) : leg.reservation === "recommended" ? 5 : 0;
  return { id: `${fromId}.${toId}`, fromId, toId, leg, km, departures: deps, ticketEur, reservationEur, nightSupplementEur: leg.night ? Math.round(between(r, 35, 60)) : 0 };
}

/** Corridors where the curated network knows a night train runs (often seasonal / not daily). */
export function nightCorridors() {
  return edges.filter((e) => e.night).map((e) => ({ fromId: e.a, toId: e.b, minutes: e.minutes, reservation: e.reservation }));
}

// ── Interrail Pass (demo prices) ────────────────────────────────────────
/** Fictional demo prices (EUR, adult, 2nd class). Real prices: interrail.eu. */
const PASS_EUR: Record<string, number> = {
  "flexi-4-1m": 212, "flexi-5-1m": 246, "flexi-7-1m": 292, "flexi-10-2m": 348, "flexi-15-2m": 428,
  "cont-15d": 389, "cont-22d": 455, "cont-1m": 584, "cont-2m": 637, "cont-3m": 785,
};
export type PassOffer = { id: string; option: PassOption; priceEur: number };
export const passOffers: PassOffer[] = passOptions.map((o) => ({ id: o.id, option: o, priceEur: PASS_EUR[o.id] ?? 300 }));
export const passOfferById = Object.fromEntries(passOffers.map((p) => [p.id, p])) as Record<string, PassOffer>;
export const FIRST_CLASS_FACTOR = 1.33;

// ── Lookup by booking-flow id ───────────────────────────────────────────
export type HubKind = "stay" | "activity" | "train" | "pass";
export const hubKinds: HubKind[] = ["stay", "activity", "train", "pass"];

export function findStay(id: string) {
  const dest = id.split(".")[0];
  return staysFor(dest).find((s) => s.id === id) ?? null;
}
export function findActivity(id: string) {
  const dest = id.split(".")[0];
  return activitiesFor(dest).find((a) => a.id === id) ?? null;
}
export function findTrain(id: string, date = "") {
  const [from, to] = id.split(".");
  return from && to ? trainOffer(from, to, date) : null;
}
