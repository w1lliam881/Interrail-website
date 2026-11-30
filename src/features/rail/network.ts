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
  /** Intermediate points [lon, lat] (a → b) along the real line, so the map doesn't cut across water. Schematic. */
  shape?: [number, number][];
};

const e = (a: string, b: string, min: number, max: number, transfers: number, reservation: Reservation, confidence: Confidence, extra: Partial<Edge> = {}): Edge => ({
  a, b, minutes: [min, max], transfers, reservation, confidence, ...extra,
});

export const edges: Edge[] = [
  // Nordics & northern Germany
  e("stockholm", "copenhagen", 315, 345, 0, "required", "medium", { shape: [[16.19, 58.59], [15.62, 58.41], [14.69, 57.65], [13.77, 56.16], [13.0, 55.61]] }),
  e("copenhagen", "hamburg", 280, 330, 0, "recommended", "medium", { shape: [[11.85, 55.45], [10.38, 55.4], [9.75, 55.57], [9.43, 54.78], [9.98, 54.32]] }),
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
  e("paris", "barcelona", 400, 420, 0, "required", "medium", { shape: [[4.83, 45.76], [4.36, 43.83], [3.88, 43.6], [2.89, 42.7]] }),
  e("paris", "munich", 340, 380, 0, "required", "medium"),
  e("paris", "lucerne", 240, 270, 1, "required", "medium", { via: "Basel" }),
  e("lyon", "nice", 270, 300, 1, "recommended", "low", { via: "Marseille" }),
  e("lyon", "barcelona", 300, 330, 0, "required", "low"),
  e("nice", "cinqueterre", 300, 360, 2, "no", "low", { via: "Ventimiglia, Genova" }),
  // Iberia
  e("barcelona", "seville", 330, 360, 0, "required", "medium"),
  e("lisbon", "porto", 170, 195, 0, "required", "medium", { shape: [[-8.43, 40.2], [-8.65, 40.64]] }),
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
  // ---- Expanded network (On The Rail 2.0). All indicative, low confidence until verified against timetables.
  // Scandinavia
  e("stockholm", "gothenburg", 190, 215, 0, "required", "low", { shape: [[15.11, 59.07], [13.85, 58.39], [12.29, 58.28]] }),
  e("stockholm", "uppsala", 38, 45, 0, "no", "low"),
  e("stockholm", "are", 400, 450, 0, "required", "low", { night: true , shape: [[17.64, 59.86], [17.14, 60.67], [16.32, 62.39], [14.64, 63.18]] }),
  e("stockholm", "kiruna", 900, 1000, 0, "required", "low", { night: true }),
  e("kiruna", "abisko", 75, 90, 0, "no", "low"),
  e("uppsala", "are", 360, 410, 0, "required", "low", { night: true }),
  e("are", "trondheim", 150, 175, 0, "no", "low"),
  e("gothenburg", "oslo", 225, 270, 0, "recommended", "low", { shape: [[11.93, 58.35], [11.38, 59.12], [10.93, 59.43]] }),
  e("gothenburg", "malmo", 155, 180, 0, "recommended", "low"),
  e("malmo", "copenhagen", 35, 40, 0, "no", "low"),
  e("malmo", "lund", 10, 15, 0, "no", "low"),
  e("copenhagen", "odense", 75, 90, 0, "recommended", "low"),
  e("odense", "aarhus", 90, 105, 0, "recommended", "low"),
  e("oslo", "bergen", 400, 440, 0, "recommended", "low", { shape: [[10.25, 60.17], [8.95, 60.7], [7.5, 60.6], [6.42, 60.63]] }),
  e("oslo", "flam", 330, 360, 1, "recommended", "low", { via: "Myrdal" }),
  e("bergen", "flam", 165, 200, 1, "recommended", "low", { via: "Myrdal" }),
  e("oslo", "lillehammer", 125, 140, 0, "no", "low"),
  e("lillehammer", "trondheim", 260, 290, 0, "recommended", "low"),
  // UK & Channel
  e("london", "paris", 135, 150, 0, "required", "low", { shape: [[0.87, 51.14], [1.81, 50.9], [3.07, 50.64]] }),
  e("london", "brussels", 120, 135, 0, "required", "low", { shape: [[0.87, 51.14], [1.81, 50.9], [3.07, 50.64]] }),
  e("london", "york", 110, 125, 0, "no", "low"),
  e("york", "edinburgh", 150, 165, 0, "no", "low"),
  e("london", "bath", 80, 95, 0, "no", "low"),
  // Benelux
  e("amsterdam", "utrecht", 27, 32, 0, "no", "low"),
  e("amsterdam", "rotterdam", 40, 45, 0, "no", "low"),
  e("rotterdam", "brussels", 70, 85, 0, "recommended", "low"),
  e("brussels", "bruges", 60, 65, 0, "no", "low"),
  e("brussels", "ghent", 30, 35, 0, "no", "low"),
  e("brussels", "antwerp", 35, 45, 0, "no", "low"),
  e("brussels", "paris", 82, 90, 0, "required", "low"),
  e("brussels", "luxembourg", 190, 200, 0, "no", "low"),
  e("brussels", "cologne", 110, 120, 0, "recommended", "low"),
  e("amsterdam", "cologne", 155, 170, 0, "no", "low"),
  // France
  e("paris", "lille", 60, 65, 0, "required", "low"),
  e("paris", "strasbourg", 105, 115, 0, "required", "low"),
  e("strasbourg", "colmar", 30, 35, 0, "no", "low"),
  e("paris", "bordeaux", 125, 140, 0, "required", "low"),
  e("bordeaux", "toulouse", 120, 135, 0, "recommended", "low"),
  e("toulouse", "carcassonne", 45, 55, 0, "no", "low"),
  e("paris", "marseille", 195, 210, 0, "required", "low"),
  e("paris", "avignon", 160, 170, 0, "required", "low"),
  e("lyon", "marseille", 100, 110, 0, "required", "low"),
  e("marseille", "nice", 155, 170, 0, "recommended", "low"),
  e("lyon", "annecy", 115, 130, 0, "no", "low"),
  e("lyon", "geneva", 115, 125, 0, "no", "low"),
  e("paris", "geneva", 190, 200, 0, "required", "low"),
  e("geneva", "chamonix", 120, 150, 1, "no", "low", { via: "Saint-Gervais" }),
  // Germany
  e("hamburg", "lubeck", 40, 45, 0, "no", "low"),
  e("hamburg", "cologne", 230, 250, 0, "no", "low"),
  e("cologne", "frankfurt", 65, 80, 0, "no", "low"),
  e("frankfurt", "heidelberg", 50, 60, 0, "no", "low"),
  e("frankfurt", "munich", 195, 215, 0, "no", "low"),
  e("frankfurt", "berlin", 235, 260, 0, "no", "low"),
  e("frankfurt", "stuttgart", 75, 90, 0, "no", "low"),
  e("frankfurt", "strasbourg", 110, 125, 0, "recommended", "low"),
  e("frankfurt", "freiburg", 110, 125, 0, "no", "low"),
  e("freiburg", "basel", 40, 45, 0, "no", "low"),
  e("stuttgart", "munich", 135, 150, 0, "no", "low"),
  e("munich", "nuremberg", 65, 75, 0, "no", "low"),
  e("nuremberg", "berlin", 175, 190, 0, "no", "low"),
  e("nuremberg", "bamberg", 40, 45, 0, "no", "low"),
  e("nuremberg", "regensburg", 60, 65, 0, "no", "low"),
  e("regensburg", "munich", 85, 95, 0, "no", "low"),
  e("berlin", "dresden", 115, 125, 0, "no", "low"),
  e("berlin", "leipzig", 75, 85, 0, "no", "low"),
  e("leipzig", "dresden", 65, 70, 0, "no", "low"),
  e("dresden", "prague", 140, 150, 0, "no", "low"),
  e("munich", "fussen", 120, 130, 0, "no", "low"),
  e("munich", "innsbruck", 105, 115, 0, "no", "low"),
  // Switzerland
  e("zurich", "lucerne", 41, 50, 0, "no", "low"),
  e("zurich", "basel", 53, 60, 0, "no", "low"),
  e("zurich", "bern", 56, 60, 0, "no", "low"),
  e("zurich", "chur", 75, 80, 0, "no", "low"),
  e("zurich", "lugano", 115, 130, 0, "no", "low"),
  e("zurich", "munich", 210, 240, 0, "no", "low"),
  e("zurich", "innsbruck", 210, 240, 0, "no", "low"),
  e("basel", "paris", 185, 190, 0, "required", "low"),
  e("bern", "interlaken", 50, 55, 0, "no", "low"),
  e("interlaken", "lauterbrunnen", 20, 25, 0, "no", "low"),
  e("bern", "geneva", 100, 110, 0, "no", "low"),
  e("bern", "zermatt", 130, 145, 1, "no", "low", { via: "Visp" }),
  e("geneva", "lausanne", 35, 45, 0, "no", "low"),
  e("lausanne", "montreux", 20, 25, 0, "no", "low"),
  e("montreux", "interlaken", 180, 200, 1, "recommended", "low", { via: "Zweisimmen" }),
  e("chur", "st-moritz", 120, 130, 0, "no", "low"),
  e("lugano", "milan", 70, 80, 0, "no", "low"),
  // Austria, Czechia, Slovakia, Hungary, Poland
  e("innsbruck", "salzburg", 110, 120, 0, "no", "low"),
  e("innsbruck", "bolzano", 120, 135, 0, "no", "low"),
  e("salzburg", "zell-am-see", 80, 90, 0, "no", "low"),
  e("vienna", "graz", 150, 160, 0, "no", "low"),
  e("vienna", "bratislava", 60, 70, 0, "no", "low"),
  e("bratislava", "budapest", 140, 150, 0, "no", "low"),
  e("vienna", "brno", 90, 100, 0, "no", "low"),
  e("brno", "prague", 150, 165, 0, "no", "low"),
  e("prague", "cesky-krumlov", 180, 220, 1, "no", "low", { via: "České Budějovice" }),
  e("warsaw", "krakow", 140, 160, 0, "required", "low"),
  e("warsaw", "gdansk", 160, 180, 0, "required", "low"),
  e("berlin", "warsaw", 330, 360, 0, "recommended", "low"),
  e("berlin", "poznan", 160, 170, 0, "recommended", "low"),
  e("poznan", "warsaw", 150, 165, 0, "required", "low"),
  e("wroclaw", "krakow", 160, 180, 0, "recommended", "low"),
  // Balkans & south-east
  e("sarajevo", "mostar", 110, 125, 0, "recommended", "low"),
  e("sofia", "plovdiv", 140, 170, 0, "recommended", "low"),
  e("bucharest", "brasov", 150, 180, 0, "recommended", "low"),
  e("brasov", "sighisoara", 120, 140, 0, "recommended", "low"),
  e("budapest", "bucharest", 840, 960, 0, "required", "low", { night: true }),
  e("sofia", "istanbul", 600, 720, 0, "required", "low", { night: true }),
  e("thessaloniki", "athens", 245, 270, 0, "recommended", "low"),
  // Italy
  e("milan", "venice", 135, 150, 0, "required", "low"),
  e("milan", "florence", 110, 120, 0, "required", "low"),
  e("milan", "turin", 50, 60, 0, "required", "low"),
  e("milan", "verona", 75, 85, 0, "required", "low"),
  e("verona", "venice", 70, 75, 0, "required", "low"),
  e("verona", "bolzano", 90, 100, 0, "no", "low"),
  e("milan", "genoa", 90, 110, 0, "recommended", "low"),
  e("genoa", "cinqueterre", 75, 100, 0, "no", "low"),
  e("milan", "como", 35, 40, 0, "no", "low"),
  e("florence", "bologna", 35, 40, 0, "required", "low"),
  e("bologna", "venice", 85, 90, 0, "required", "low"),
  e("bologna", "milan", 60, 65, 0, "required", "low"),
  e("florence", "pisa", 50, 60, 0, "no", "low"),
  e("pisa", "lucca", 25, 30, 0, "no", "low"),
  e("florence", "siena", 90, 100, 0, "no", "low"),
  e("rome", "bari", 240, 270, 0, "required", "low"),
  e("bari", "lecce", 80, 95, 0, "no", "low"),
  e("venice", "trieste", 120, 130, 0, "no", "low"),
  // Iberia
  e("barcelona", "madrid", 150, 180, 0, "required", "low"),
  e("barcelona", "girona", 38, 45, 0, "required", "low"),
  e("barcelona", "valencia", 165, 180, 0, "required", "low"),
  e("madrid", "seville", 150, 165, 0, "required", "low"),
  e("madrid", "valencia", 100, 115, 0, "required", "low"),
  e("madrid", "malaga", 160, 180, 0, "required", "low"),
  e("madrid", "cordoba", 105, 120, 0, "required", "low"),
  e("cordoba", "seville", 45, 50, 0, "required", "low"),
  e("madrid", "toledo", 33, 35, 0, "required", "low"),
  e("madrid", "granada", 200, 215, 0, "required", "low"),
  e("seville", "cadiz", 95, 105, 0, "no", "low"),
  e("madrid", "bilbao", 290, 320, 0, "required", "low"),
  e("lisbon", "sintra", 40, 45, 0, "no", "low"),
  e("lisbon", "faro", 180, 200, 0, "required", "low"),
  e("porto", "coimbra", 60, 70, 0, "required", "low"),
  e("coimbra", "lisbon", 105, 120, 0, "required", "low"),
];

/** Direct neighbours of a destination in the curated network, quickest first. */
export function neighbours(id: string) {
  return edges
    .filter((x) => x.a === id || x.b === id)
    .map((x) => ({ id: x.a === id ? x.b : x.a, edge: x }))
    .sort((p, q) => p.edge.minutes[0] - q.edge.minutes[0]);
}
