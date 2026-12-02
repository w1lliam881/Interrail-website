"use client";

import { destinationById } from "@/features/destinations/data";
import { buildRoute, tripEndDate } from "./route";
import type { Trip } from "./schema";

export type TripStatus = "draft" | "upcoming" | "ongoing" | "completed";

/** Derived from the trip's dates and stops – nothing is stored. */
export function tripStatus(t: Trip, today = new Date().toISOString().slice(0, 10)): TripStatus {
  if (!t.stops.length) return "draft";
  const end = tripEndDate(t);
  if (end < today) return "completed";
  if (t.startDate <= today) return "ongoing";
  return "upcoming";
}

function download(name: string, type: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "") || "trip";

/** Full backup of the trip as JSON (can be kept as a personal copy). */
export function exportJson(t: Trip) {
  download(`${slug(t.name)}.json`, "application/json", JSON.stringify({ format: "on-the-rail-trip", version: 1, trip: t }, null, 2));
}

/** Calendar file: one all-day event per stay, plus timed events for trains the user entered. */
export function exportIcs(t: Trip, locale: "sv" | "en") {
  const ymd = (d: string) => d.replace(/-/g, "");
  const esc = (s: string) => s.replace(/[\\,;]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
  const addDays = (d: string, n: number) => {
    const x = new Date(d + "T12:00:00Z");
    x.setUTCDate(x.getUTCDate() + n);
    return x.toISOString().slice(0, 10);
  };
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//On The Rail//Trip//EN", "CALSCALE:GREGORIAN"];
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  for (const p of buildRoute(t).slice(1)) {
    if (p.nights === 0) continue;
    lines.push("BEGIN:VEVENT", `UID:${t.id}-${p.stopId}@ontherail`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(p.arrival)}`, `DTEND;VALUE=DATE:${ymd(addDays(p.arrival, p.nights))}`, `SUMMARY:${esc(`${p.destination.name[locale]} – ${t.name}`)}`, "END:VEVENT");
  }
  for (const d of t.trainDetails) {
    if (!d.departs) continue;
    const from = destinationById[d.fromId]?.name[locale] ?? d.fromId;
    const to = destinationById[d.toId]?.name[locale] ?? d.toId;
    const end = d.arrives && d.arrives > d.departs ? d.arrives : d.departs;
    lines.push(
      "BEGIN:VEVENT", `UID:${t.id}-${d.id}@ontherail`, `DTSTAMP:${stamp}`,
      `DTSTART:${ymd(d.date)}T${d.departs.replace(":", "")}00`, `DTEND:${ymd(d.date)}T${end.replace(":", "")}00`,
      `SUMMARY:${esc(`🚆 ${from} → ${to}${d.trainNumber ? ` (${d.operator} ${d.trainNumber})` : ""}`)}`,
      ...(d.bookingRef ? [`DESCRIPTION:${esc(d.bookingRef)}`] : []), "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  download(`${slug(t.name)}.ics`, "text/calendar", lines.join("\r\n"));
}
