"use client";

/**
 * Smart recommendations for a trip – local, transparent rules over the trip itself, the visitor's interests,
 * Hidden Gems and the route engine. Nothing is ever changed without the user's click: `applyRecommendation`
 * runs only from an "Accept" button and returns an undo. Dismissed ids live on the trip (`trip.dismissed`).
 */
import type { L10n } from "@/i18n/copy";
import type { Locale } from "@/i18n/provider";
import { destinations, destinationById, type Tag } from "@/features/destinations/data";
import { photos } from "@/features/destinations/photos";
import { haversineKm } from "@/features/route/distance";
import { proposals } from "@/features/route/proposals";
import { inNetwork } from "@/features/route/rail-provider";
import { gemsAlongTrip } from "@/features/explore/along-route";
import { gems } from "@/features/demo/content/gems";
import { addItemToTrip } from "@/features/demo/add-to-trip";
import { buildRoute } from "./route";
import { estimateTrip } from "./estimate";
import { tripStatus } from "./export";
import { getTrip, tripActions, uid } from "./store";
import type { Stop, Trip } from "./schema";

export type RecKind = "gem" | "interest" | "order" | "budget" | "freeDay";

export type RecAction =
  | { type: "addGem"; gemId: string }
  | { type: "insertStop"; destinationId: string; index: number; nights: number }
  | { type: "reorder"; order: string[] }
  | { type: "shorten"; stopId: string }
  | { type: "setBudget"; amount: number }
  | { type: "planDay"; destinationId: string; date: string; title: L10n; gemId?: string };

export type Recommendation = {
  id: string;
  kind: RecKind;
  title: L10n;
  body: L10n;
  accept: L10n;
  photo?: string;
  href?: string;
  action: RecAction;
};

const fmt = (x: number, cur: string, loc: string) => new Intl.NumberFormat(loc, { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(Math.round(x));
const money = (x: number, cur: string) => ({ sv: fmt(x, cur, "sv-SE"), en: fmt(x, cur, "en-GB") });
const tagName: Record<Tag, L10n> = {
  city: { sv: "stadsliv", en: "city life" }, coast: { sv: "kust", en: "coast" }, mountains: { sv: "berg", en: "mountains" },
  culture: { sv: "kultur", en: "culture" }, food: { sv: "mat", en: "food" }, nightlife: { sv: "nattliv", en: "nightlife" },
  nature: { sv: "natur", en: "nature" }, scenic: { sv: "vackra vyer", en: "scenery" },
};
const name = (id: string): L10n => destinationById[id]?.name ?? { sv: id, en: id };

/** Distance (km) from p to the segment a–b (local equirectangular projection). */
function segKm(p: { lat: number; lon: number }, a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const k = Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  const ax = a.lon * k, bx = b.lon * k, px = p.lon * k;
  const dx = bx - ax, dy = b.lat - a.lat;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (p.lat - a.lat) * dy) / len)) : 0;
  return haversineKm(p, { lon: (ax + t * dx) / k, lat: a.lat + t * dy });
}

const addDays = (iso: string, d: number) => {
  const x = new Date(iso + "T12:00:00Z");
  x.setUTCDate(x.getUTCDate() + d);
  return x.toISOString().slice(0, 10);
};

/** All current recommendations for a trip (dismissed ones filtered out), most useful first. */
export function recommendationsFor(trip: Trip, interests: Tag[], locale: Locale): Recommendation[] {
  if (tripStatus(trip) === "completed" || !trip.stops.length) return [];
  const out: Recommendation[] = [];
  const route = buildRoute(trip);
  const ids = route.map((p) => p.destination.id);
  const inTrip = new Set(ids);

  // 1 · A Hidden Gem close to the route
  // Gems at the departure city aren't "on the way" – skip those.
  const gem = gemsAlongTrip(trip, 45).find((g) => !g.inTrip && !(g.where === "stop" && g.nearDestinationId === trip.originId) && !trip.dismissed.includes(`gem:${g.gem.id}`));
  if (gem) {
    const near = name(gem.nearDestinationId);
    out.push({
      id: `gem:${gem.gem.id}`, kind: "gem", photo: gem.gem.photo, href: `/gems/${gem.gem.id}`,
      title: { sv: `Du passerar nära ${gem.gem.name.sv}`, en: `You're passing close to ${gem.gem.name.en}` },
      body: {
        sv: `${gem.km ? `Ungefär ${gem.km} km från` : "I"} ${near.sv}${gem.where === "line" ? " – en liten omväg på vägen" : ""}. ${gem.gem.bestTime.sv}`,
        en: `${gem.km ? `About ${gem.km} km from` : "In"} ${near.en}${gem.where === "line" ? " – a small detour on the way" : ""}. ${gem.gem.bestTime.en}`,
      },
      accept: { sv: "Lägg till i resan", en: "Add to trip" },
      action: { type: "addGem", gemId: gem.gem.id },
    });
  }

  // 2 · A destination near the route that matches the visitor's interests
  const wanted = new Set<string>([...interests, ...trip.preferences]);
  if (wanted.size && route.length >= 2) {
    let best: { id: string; score: number; km: number; matches: Tag[] } | null = null;
    for (const d of destinations) {
      if (inTrip.has(d.id) || !photos[d.id] || !inNetwork(d.id) || trip.dismissed.includes(`interest:${d.id}`)) continue;
      const matches = d.tags.filter((t) => wanted.has(t));
      if (matches.length < 2) continue;
      let km = Infinity;
      for (let i = 1; i < route.length; i++) km = Math.min(km, segKm(d, route[i - 1].destination, route[i].destination));
      if (km > 70) continue;
      const score = matches.length * 10 - km / 8 + (d.line ? 3 : 0);
      if (!best || score > best.score) best = { id: d.id, score, km, matches };
    }
    if (best) {
      // Cheapest place to insert it (smallest detour).
      let index = trip.stops.length, extra = Infinity;
      for (let i = 0; i <= trip.stops.length; i++) {
        const a = route[i].destination, b = route[i + 1]?.destination;
        const d = destinationById[best.id];
        const cost = b ? haversineKm(a, d) + haversineKm(d, b) - haversineKm(a, b) : haversineKm(a, d) * 1.5;
        if (cost < extra) (extra = cost), (index = i);
      }
      const nm = name(best.id);
      const tagsSv = best.matches.slice(0, 3).map((x) => tagName[x].sv).join(", "), tagsEn = best.matches.slice(0, 3).map((x) => tagName[x].en).join(", ");
      out.push({
        id: `interest:${best.id}`, kind: "interest", photo: best.id, href: `/destinations/${best.id}`,
        title: { sv: `${nm.sv} matchar dina intressen`, en: `${nm.en} matches your interests` },
        body: {
          sv: `Ligger nära din rutt (≈ ${Math.round(best.km)} km) och passar ${tagsSv}. Läggs in där omvägen blir minst.`,
          en: `Close to your route (≈ ${Math.round(best.km)} km) and good for ${tagsEn}. Added where the detour is smallest.`,
        },
        accept: { sv: `Lägg till ${nm.sv}`, en: `Add ${nm.en}` },
        action: { type: "insertStop", destinationId: best.id, index, nights: trip.style === "fast" ? 1 : 2 },
      });
    }
  }

  // 3 · A better order of the stops (route engine, indicative times)
  if (trip.stops.length >= 3) {
    const list = proposals(trip.originId, trip.stops.map((s) => s.destinationId));
    const cur = list[0];
    const mean = (p: (typeof list)[number]) => (p.metrics.total[0] + p.metrics.total[1]) / 2;
    const better = list.slice(1).sort((a, b) => mean(a) - mean(b))[0];
    if (cur && better && mean(cur) - mean(better) >= 45) {
      const order = better.order.map((i) => trip.stops[i].id);
      const id = `order:${better.order.join("-")}`;
      if (!trip.dismissed.includes(id)) {
        const saved = mean(cur) - mean(better);
        const seq = better.order.map((i) => name(trip.stops[i].destinationId));
        out.push({
          id, kind: "order",
          title: { sv: "Överväg att ändra ordningen på stoppen", en: "Consider changing the order of these stops" },
          body: {
            sv: `${seq.map((x) => x.sv).join(" → ")} sparar ungefär ${Math.round(saved / 30) / 2} h restid (typiska tider, inte tidtabeller).`,
            en: `${seq.map((x) => x.en).join(" → ")} saves about ${Math.round(saved / 30) / 2} h on the train (typical times, not timetables).`,
          },
          accept: { sv: "Använd ordningen", en: "Use this order" },
          action: { type: "reorder", order },
        });
      }
    }
  }

  // 4 · Budget: over target, or no target yet
  const est = estimateTrip(trip);
  if (trip.budget > 0 && est.total > trip.budget * 1.02) {
    const pricey = [...est.stops].filter((s) => s.nights >= 2).sort((a, b) => b.total / b.nights - a.total / a.nights)[0];
    const id = `budget:over:${Math.round(est.total / 500)}`;
    if (!trip.dismissed.includes(id)) {
      const over = money(est.total - trip.budget, trip.currency);
      out.push(
        pricey
          ? {
              id, kind: "budget",
              title: { sv: "Din uppskattade budget är över målet", en: "Your estimated budget is over target" },
              body: {
                sv: `Uppskattningen ligger ≈ ${over.sv} över din budget. En natt mindre i ${name(pricey.destinationId).sv} sparar ≈ ${money(pricey.total / pricey.nights, trip.currency).sv}.`,
                en: `The estimate is ≈ ${over.en} above your budget. One night less in ${name(pricey.destinationId).en} saves ≈ ${money(pricey.total / pricey.nights, trip.currency).en}.`,
              },
              accept: { sv: `En natt mindre i ${name(pricey.destinationId).sv}`, en: `One night less in ${name(pricey.destinationId).en}` },
              action: { type: "shorten", stopId: pricey.stopId },
            }
          : {
              id, kind: "budget",
              title: { sv: "Din uppskattade budget är över målet", en: "Your estimated budget is over target" },
              body: { sv: `Uppskattningen ligger ≈ ${over.sv} över din budget.`, en: `The estimate is ≈ ${over.en} above your budget.` },
              accept: { sv: "Justera målet", en: "Adjust the target" },
              action: { type: "setBudget", amount: est.total },
            },
      );
    }
  } else if (trip.budget <= 0 && est.total > 0 && !trip.dismissed.includes("budget:set")) {
    out.push({
      id: "budget:set", kind: "budget",
      title: { sv: "Sätt ett budgetmål", en: "Set a budget target" },
      body: {
        sv: `Resan uppskattas till ≈ ${money(est.total, trip.currency).sv} (${money(est.perDay, trip.currency).sv}/dag). Ett mål gör det lättare att se när kostnaden växer.`,
        en: `The trip is estimated at ≈ ${money(est.total, trip.currency).en} (${money(est.perDay, trip.currency).en}/day). A target makes it easier to see when costs grow.`,
      },
      accept: { sv: "Använd uppskattningen som mål", en: "Use the estimate as target" },
      action: { type: "setBudget", amount: est.total },
    });
  }

  // 5 · An unplanned full day
  const planned = new Set(trip.activities.map((a) => `${a.destinationId}|${a.date}`));
  for (const p of route.slice(1)) {
    if (p.nights < 2) continue;
    let free: string | null = null;
    for (let k = 1; k < p.nights; k++) {
      const date = addDays(p.arrival, k);
      if (!planned.has(`${p.destination.id}|${date}`)) { free = date; break; }
    }
    if (!free) continue;
    const id = `free:${p.destination.id}:${free}`;
    if (trip.dismissed.includes(id)) continue;
    const g = gems.find((x) => x.destinationId === p.destination.id && !trip.activities.some((a) => a.refId === x.id));
    const city = p.destination.name;
    const d = new Date(free + "T12:00:00Z");
    const day = { sv: d.toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "short" }), en: d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" }) };
    out.push({
      id, kind: "freeDay", photo: g?.photo ?? p.destination.id,
      title: { sv: `Du har en oplanerad dag i ${city.sv}`, en: `You have an unplanned day in ${city.en}` },
      body: g
        ? { sv: `${day.sv} – förslag: ${g.name.sv} – ${g.bestTime.sv.toLowerCase()}`, en: `${day.en} – idea: ${g.name.en} – ${g.bestTime.en.toLowerCase()}` }
        : { sv: `${day.sv}: lägg in en lugn dag att upptäcka staden till fots – eller planera något eget.`, en: `${day.en}: add a slow day to explore the city on foot – or plan something of your own.` },
      accept: g ? { sv: `Planera ${g.name.sv}`, en: `Plan ${g.name.en}` } : { sv: "Lägg in en stadspromenad", en: "Add a city walk" },
      action: {
        type: "planDay", destinationId: p.destination.id, date: free, gemId: g?.id,
        title: g ? g.name : { sv: `Stadspromenad i ${city.sv}`, en: `City walk in ${city.en}` },
      },
    });
    break;
  }

  return out;
}

/** Performs a recommendation (only ever called from the user's "Accept"). Returns an undo. */
export function applyRecommendation(tripId: string, rec: Recommendation, locale: Locale): (() => void) | null {
  const t = getTrip(tripId);
  if (!t) return null;
  const snapshot = { stops: t.stops, activities: t.activities, budget: t.budget };
  const undoRoute = () => tripActions.update(tripId, { stops: snapshot.stops, activities: snapshot.activities });
  const a = rec.action;
  switch (a.type) {
    case "addGem": {
      const r = addItemToTrip(tripId, { kind: "gem", id: a.gemId }, locale);
      return r.ok ? undoRoute : null;
    }
    case "insertStop": {
      const stops: Stop[] = [...t.stops];
      stops.splice(Math.min(a.index, stops.length), 0, { id: uid(), destinationId: a.destinationId, nights: a.nights, note: "" });
      tripActions.update(tripId, { stops });
      return undoRoute;
    }
    case "reorder": {
      const byId = new Map(t.stops.map((s) => [s.id, s]));
      const next = a.order.map((id) => byId.get(id)).filter((s): s is Stop => !!s);
      if (next.length !== t.stops.length) return null;
      tripActions.reorderStops(tripId, next);
      return () => tripActions.reorderStops(tripId, snapshot.stops);
    }
    case "shorten": {
      const s = t.stops.find((x) => x.id === a.stopId);
      if (!s || s.nights < 1) return null;
      tripActions.updateStop(tripId, s.id, { nights: s.nights - 1 });
      return undoRoute;
    }
    case "setBudget": {
      const step = t.currency === "EUR" || t.currency === "GBP" || t.currency === "USD" ? 50 : 500;
      tripActions.update(tripId, { budget: Math.ceil(a.amount / step) * step });
      return () => tripActions.update(tripId, { budget: snapshot.budget });
    }
    case "planDay": {
      const g = a.gemId ? gems.find((x) => x.id === a.gemId) : null;
      tripActions.saveActivity(tripId, {
        destinationId: a.destinationId, date: a.date, title: a.title[locale], time: g ? "09:00" : "10:00",
        notes: g ? g.howTo[locale] : "", url: "", source: g ? "gem" : "user", refId: g?.id ?? "",
      });
      return () => tripActions.update(tripId, { activities: snapshot.activities });
    }
  }
}

export function dismissRecommendation(tripId: string, id: string) {
  const t = getTrip(tripId);
  if (t && !t.dismissed.includes(id)) tripActions.update(tripId, { dismissed: [...t.dismissed, id] });
}
export function restoreRecommendation(tripId: string, id: string) {
  const t = getTrip(tripId);
  if (t) tripActions.update(tripId, { dismissed: t.dismissed.filter((x) => x !== id) });
}
