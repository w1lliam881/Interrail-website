/**
 * Curated rail network between On The Rail destinations.
 *
 * IMPORTANT – these are TYPICAL journey times compiled from general knowledge of European rail services
 * (fastest regular daytime connections, mid-2020s). They are NOT timetables and have NOT yet been verified
 * against operator timetables. The UI always labels them as estimates. Verify each edge against the
 * operator's own timetable before launch and update `verified`.
 *
 * minutes: [typical fastest, typical slower] door-to-door between the cities' main stations.
 * transfers: typical number of changes on the fastest common connection.
 * reservation: "required" (e.g. TGV, Eurostar, Frecciarossa, AVE, SJ high-speed), "recommended", "no".
 */
export type Reservation = "required" | "recommended" | "no";
export type Confidence = "medium" | "low";

export type Edge = {
  a: string;
  b: string;
  minutes: [number, number];
  transfers: number;
  via?: string; // where the change usually happens (free text, not a destination id)
  reservation: Reservation;
  night?: boolean; // a night train is known to run on this corridor (often seasonal / not daily)
  confidence: Confidence;
  verified?: string; // ISO date when checked against an operator timetable
};

const e = (a: string, b: string, min: number, max: number, transfers: number, reservation: Reservation, confidence: Confidence, extra: Partial<Edge> = {}): Edge => ({
  a, b, minutes: [min, max], transfers, reservation, confidence, ...extra,
});

export const edges: Edge[] = [
  // Nordics & northern Germany
  e("stockholm", "copenhagen", 315, 345, 0, "required", "medium"),
  e("copenhagen", "hamburg", 280, 330, 0, "recommended", "medium"),
  e("hamburg", "berlin", 105, 130, 0, "no", "medium"),
  e("hamburg", "amsterdam", 315, 345, 0, "no", "medium"),
  e("hamburg", "munich", 345, 390, 0, "no", "medium"),
  // Benelux & France
  e("amsterdam", "berlin", 375, 405, 0, "no", "medium"),
  e("amsterdam", "paris", 200, 220, 0, "required", "medium"),
  e("amsterdam", "bruges", 180, 210, 1, "no", "medium", { via: "Bryssel / Brussels" }),
  e("bruges", "paris", 150, 180, 1, "required", "medium", { via: "Bryssel / Brussels" }),
  e("paris", "lyon", 115, 125, 0, "required", "medium"),
  e("paris", "nice", 345, 375, 0, "required", "medium", { night: true }),
  e("paris", "barcelona", 400, 420, 0, "required", "medium"),
  e("paris", "munich", 340, 380, 0, "required", "medium"),
  e("paris", "lucerne", 240, 270, 1, "required", "medium", { via: "Basel" }),
  e("lyon", "nice", 270, 300, 1, "recommended", "low", { via: "Marseille" }),
  e("lyon", "barcelona", 300, 330, 0, "required", "low"),
  e("nice", "cinqueterre", 300, 360, 2, "no", "low", { via: "Ventimiglia, Genova" }),
  // Iberia
  e("barcelona", "seville", 330, 360, 0, "required", "medium"),
  e("lisbon", "porto", 170, 195, 0, "required", "medium"),
  // Switzerland & Alps
  e("lucerne", "lauterbrunnen", 130, 150, 1, "no", "medium", { via: "Interlaken Ost" }),
  e("lucerne", "munich", 255, 285, 1, "no", "low", { via: "Zürich" }),
  e("lucerne", "florence", 330, 360, 1, "required", "low", { via: "Milano" }),
  e("munich", "salzburg", 100, 120, 0, "no", "medium"),
  e("munich", "vienna", 235, 255, 0, "no", "medium"),
  e("munich", "prague", 330, 360, 0, "no", "low"),
  e("munich", "venice", 390, 420, 1, "recommended", "low", { via: "Verona", night: true }),
  e("salzburg", "vienna", 145, 160, 0, "no", "medium"),
  e("salzburg", "hallstatt", 120, 150, 1, "no", "low", { via: "Attnang-Puchheim + färja/ferry" }),
  e("vienna", "hallstatt", 180, 210, 1, "no", "low", { via: "Attnang-Puchheim + färja/ferry" }),
  // Central & Eastern Europe
  e("berlin", "prague", 255, 275, 0, "no", "medium"),
  e("berlin", "munich", 240, 270, 0, "no", "medium"),
  e("berlin", "krakow", 450, 510, 1, "no", "low", { via: "Wrocław" }),
  e("prague", "vienna", 240, 260, 0, "no", "medium"),
  e("prague", "krakow", 420, 480, 1, "no", "low", { night: true }),
  e("vienna", "budapest", 155, 170, 0, "no", "medium"),
  e("vienna", "krakow", 420, 480, 0, "no", "low", { night: true }),
  e("vienna", "ljubljana", 360, 390, 0, "no", "low"),
  e("vienna", "zagreb", 360, 400, 0, "no", "low"),
  e("vienna", "venice", 420, 450, 0, "recommended", "low", { night: true }),
  e("budapest", "zagreb", 360, 420, 0, "no", "low"),
  e("budapest", "krakow", 600, 660, 0, "recommended", "low", { night: true }),
  // Balkans & Adriatic
  e("ljubljana", "zagreb", 135, 150, 0, "no", "medium"),
  e("ljubljana", "venice", 240, 300, 2, "no", "low", { via: "Trieste" }),
  e("zagreb", "split", 390, 420, 0, "recommended", "low", { night: true }),
  // Italy
  e("venice", "florence", 125, 140, 0, "required", "medium"),
  e("florence", "rome", 95, 105, 0, "required", "medium"),
  e("rome", "naples", 70, 80, 0, "required", "medium"),
  e("florence", "cinqueterre", 150, 180, 1, "no", "medium", { via: "Pisa" }),
];

/** Direct neighbours of a destination in the curated network, quickest first. */
export function neighbours(id: string) {
  return edges
    .filter((x) => x.a === id || x.b === id)
    .map((x) => ({ id: x.a === id ? x.b : x.a, edge: x }))
    .sort((p, q) => p.edge.minutes[0] - q.edge.minutes[0]);
}
