/**
 * Data verification conventions used everywhere in the product.
 *  verified    – checked against an authoritative source (e.g. an operator timetable) for this purpose
 *  indicative  – typical value from curated knowledge; plausible but NOT checked against a timetable
 *  estimated   – computed by us (e.g. from geography); a rough guide only
 *  user        – entered by the user (e.g. from their own booking)
 *  unavailable – we don't have reliable information
 */
export type DataStatus = "verified" | "indicative" | "estimated" | "user" | "unavailable";

export type Source = {
  id: string; // e.g. "curated-rail-network", "geography", "wikipedia", "wikidata", "user"
  label: string;
  url?: string;
  license?: string;
};

export const sources = {
  curatedRail: { id: "curated-rail-network", label: "On The Rail – kurerat tågnät (ej verifierat mot tidtabell)" },
  geography: { id: "geography", label: "Geografisk beräkning (fågelvägen)" },
  wikipedia: { id: "wikipedia", label: "Wikipedia", license: "CC BY-SA 4.0" },
  wikidata: { id: "wikidata", label: "Wikidata", license: "CC0" },
  user: { id: "user", label: "Du" },
} satisfies Record<string, Source>;
