/**
 * Contextual links to real travel services. These are plain links to public pages – NOT integrations:
 * we never check prices, availability or timetables on these sites and never present such data.
 * Formats used: documented URL schemes (Google Maps), long-standing public search URLs (Booking.com, Airbnb),
 * and operator home pages (stable; they redirect to the visitor's language).
 */
import type { Destination } from "@/features/destinations/data";

export type ExternalLink = { id: string; label: string; url: string; kind: "stay" | "rail" | "guide" | "map" | "official" };

const enc = encodeURIComponent;

export function stayLinks(d: Destination, opts: { checkIn?: string; checkOut?: string; adults?: number } = {}): ExternalLink[] {
  const place = `${d.name.en}, ${d.country.en}`;
  const adults = Math.max(1, opts.adults ?? 2);
  const dates = opts.checkIn && opts.checkOut && opts.checkOut > opts.checkIn;
  const booking = new URLSearchParams({ ss: place, group_adults: String(adults), no_rooms: "1" });
  const airbnb = new URLSearchParams({ adults: String(adults) });
  if (dates) {
    booking.set("checkin", opts.checkIn!);
    booking.set("checkout", opts.checkOut!);
    airbnb.set("checkin", opts.checkIn!);
    airbnb.set("checkout", opts.checkOut!);
  }
  return [
    { id: "booking", label: "Booking.com", url: `https://www.booking.com/searchresults.html?${booking}`, kind: "stay" },
    { id: "airbnb", label: "Airbnb", url: `https://www.airbnb.com/s/${enc(place)}/homes?${airbnb}`, kind: "stay" },
    // Hostelworld has no documented public search URL, so we use a site search that always resolves to its city pages.
    { id: "hostelworld", label: "Hostelworld", url: `https://www.google.com/search?q=${enc(`${d.name.en} hostels site:hostelworld.com`)}`, kind: "stay" },
  ];
}

export const mapLink = (d: { lat: number; lon: number }): ExternalLink => ({
  id: "gmaps", label: "Google Maps", url: `https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lon}`, kind: "map",
});

export const wikiUrl = (lang: "sv" | "en", title: string) => `https://${lang}.wikipedia.org/wiki/${enc(title.replace(/ /g, "_"))}`;
export const wikivoyageUrl = (lang: "sv" | "en", title: string) => `https://${lang}.wikivoyage.org/wiki/${enc(title.replace(/ /g, "_"))}`;

/** National operators by country (home pages). */
export const operators: Record<string, { name: string; url: string }> = {
  SE: { name: "SJ", url: "https://www.sj.se" },
  DK: { name: "DSB", url: "https://www.dsb.dk" },
  NO: { name: "Vy", url: "https://www.vy.no" },
  FI: { name: "VR", url: "https://www.vr.fi" },
  GB: { name: "National Rail", url: "https://www.nationalrail.co.uk" },
  NL: { name: "NS", url: "https://www.ns.nl" },
  BE: { name: "SNCB", url: "https://www.belgiantrain.be" },
  LU: { name: "CFL", url: "https://www.cfl.lu" },
  FR: { name: "SNCF Connect", url: "https://www.sncf-connect.com" },
  DE: { name: "Deutsche Bahn", url: "https://int.bahn.de" },
  CH: { name: "SBB", url: "https://www.sbb.ch" },
  AT: { name: "ÖBB", url: "https://www.oebb.at" },
  CZ: { name: "České dráhy", url: "https://www.cd.cz" },
  SK: { name: "ZSSK", url: "https://www.zssk.sk" },
  PL: { name: "PKP Intercity", url: "https://www.intercity.pl" },
  HU: { name: "MÁV", url: "https://www.mavcsoport.hu" },
  SI: { name: "Slovenske železnice", url: "https://potniski.sz.si" },
  HR: { name: "HŽPP", url: "https://www.hzpp.hr" },
  RS: { name: "Srbijavoz", url: "https://srbijavoz.rs" },
  BA: { name: "ŽFBH", url: "https://www.zfbh.ba" },
  BG: { name: "BDZ", url: "https://www.bdz.bg" },
  RO: { name: "CFR Călători", url: "https://www.cfrcalatori.ro" },
  GR: { name: "Hellenic Train", url: "https://www.hellenictrain.gr" },
  TR: { name: "TCDD Taşımacılık", url: "https://www.tcddtasimacilik.gov.tr" },
  IT: { name: "Trenitalia", url: "https://www.trenitalia.com" },
  ES: { name: "Renfe", url: "https://www.renfe.com" },
  PT: { name: "CP", url: "https://www.cp.pt" },
};

/** Where to check a train leg: the departure country's operator (+ arrival country's if different) and independent guides. */
export function railLinks(fromCc: string, toCc: string): ExternalLink[] {
  const out: ExternalLink[] = [];
  for (const cc of [...new Set([fromCc, toCc])]) {
    const o = operators[cc];
    if (o) out.push({ id: `op-${cc}`, label: o.name, url: o.url, kind: "rail" });
  }
  out.push({ id: "seat61", label: "Seat61", url: "https://www.seat61.com", kind: "guide" });
  return out;
}

export const interrailLink: ExternalLink = { id: "interrail", label: "Interrail", url: "https://www.interrail.eu", kind: "official" };
