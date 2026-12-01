/**
 * Demo trips (the initial state of the shared demo database). Dates are relative to today so the demo
 * always has an upcoming trip, a trip in planning, completed trips with memories and a group trip.
 * Train times, prices and bookings here are fictional demo data and are labelled as such in the UI.
 */
import { daysFromToday, hoursAgo, daysAgo } from "./time";
import { ME } from "./content/users";

type Locale = "sv" | "en";
const L = (locale: Locale, sv: string, en: string) => (locale === "sv" ? sv : en);

function addDays(iso: string, n: number) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
let n = 0;
const id = (p: string) => `${p}-${(++n).toString(36)}`;

/** Arrival date for each stop index (0-based), from the start date and nights. */
function arrivals(start: string, nights: number[]) {
  const out: string[] = [];
  let d = start;
  for (const x of nights) {
    out.push(d);
    d = addDays(d, x);
  }
  return out;
}

function currentLocale(): Locale {
  try {
    return localStorage.getItem("locale") === "en" ? "en" : "sv";
  } catch {
    return "sv";
  }
}

const booking = (o: Record<string, unknown>) => ({ id: id("bk"), demo: true, status: "confirmed", reference: "", notes: "", filePath: "", fileName: "", createdAt: daysAgo(5), ...o });

export function seedTrips(locale: Locale = currentLocale()) {
  n = 0;
  const now = new Date().toISOString();

  // 1 · Upcoming: Christmas markets and the Alps.
  const s1 = daysFromToday(16);
  const r1 = [
    { d: "copenhagen", n: 1 }, { d: "hamburg", n: 1 }, { d: "munich", n: 2 }, { d: "salzburg", n: 2 }, { d: "innsbruck", n: 2 }, { d: "verona", n: 1 }, { d: "venice", n: 3 },
  ];
  const a1 = arrivals(s1, r1.map((x) => x.n));
  const stops1 = r1.map((x) => ({ id: id("st"), destinationId: x.d, nights: x.n, note: "" }));
  stops1[3].note = L(locale, "Julmarknaden på Domplatz – och Mozartkulor till mamma.", "Christmas market on Domplatz – and Mozartkugeln for Mum.");
  const trip1 = {
    id: "trip-alpine-december",
    name: L(locale, "Jul i Alperna", "Alpine Christmas"),
    startDate: s1, originId: "stockholm", budget: locale === "sv" ? 16000 : 1450, currency: locale === "sv" ? "SEK" : "EUR",
    preferences: ["mountains", "culture", "food"], travellers: 1, style: "balanced", cover: "salzburg",
    stops: stops1,
    pass: { type: "flexi-7-1m", validFrom: s1, notes: L(locale, "Mobilpass i Rail Planner-appen (demo).", "Mobile pass in the Rail Planner app (demo).") },
    trainDetails: [
      { id: id("td"), fromId: "stockholm", toId: "copenhagen", date: a1[0], departs: "06:21", arrives: "11:38", operator: "SJ", trainNumber: "SJ 531", reservation: "booked", bookingRef: "DEMO-SJ-4821" },
      { id: id("td"), fromId: "hamburg", toId: "munich", date: a1[2], departs: "08:24", arrives: "14:31", operator: "DB", trainNumber: "ICE 787", reservation: "booked", bookingRef: "DEMO-DB-1190" },
      { id: id("td"), fromId: "innsbruck", toId: "verona", date: a1[5], departs: "10:36", arrives: "14:02", operator: "ÖBB/DB", trainNumber: "EC 87", reservation: "todo", bookingRef: "" },
    ],
    bookings: [
      booking({ kind: "pass", title: "Interrail Global Pass – 7 travel days in 1 month", date: s1, reference: "DEMO-IR-77310", price: locale === "sv" ? 4290 : 375, currency: locale === "sv" ? "SEK" : "EUR", provider: "Interrail (demo)", refId: "pass-flexi-7" }),
      booking({ kind: "train", title: "Stockholm C → København H", date: a1[0], time: "06:21", reference: "DEMO-SJ-4821", price: locale === "sv" ? 160 : 14, currency: locale === "sv" ? "SEK" : "EUR", provider: "SJ (demo)", destinationId: "copenhagen", guests: 1, refId: "train-stockholm-copenhagen" }),
      booking({ kind: "train", title: "Hamburg Hbf → München Hbf", date: a1[2], time: "08:24", reference: "DEMO-DB-1190", price: locale === "sv" ? 60 : 5, currency: locale === "sv" ? "SEK" : "EUR", provider: "DB (demo)", destinationId: "munich", guests: 1, refId: "train-hamburg-munich" }),
      booking({ kind: "accommodation", title: "Hostel Am Mönchsberg", date: a1[3], endDate: a1[4], reference: "DEMO-H-2231", price: locale === "sv" ? 1180 : 104, currency: locale === "sv" ? "SEK" : "EUR", provider: "Demo Stays", destinationId: "salzburg", guests: 1, refId: "stay-salzburg-1" }),
      booking({ kind: "activity", title: L(locale, "Kvällsvandring genom julmarknaderna", "Evening walk through the Christmas markets"), date: a1[3], time: "17:30", reference: "DEMO-A-5530", price: locale === "sv" ? 250 : 22, currency: locale === "sv" ? "SEK" : "EUR", provider: "Salzburg Walks (demo)", destinationId: "salzburg", guests: 1, refId: "act-salzburg-1" }),
    ],
    stays: [
      { id: id("sy"), destinationId: "salzburg", name: "Hostel Am Mönchsberg", kind: "hostel", url: "", checkIn: a1[3], checkOut: a1[4], bookingStatus: "booked", notes: L(locale, "Demobokning via Travel Hub", "Demo booking via Travel Hub") },
      { id: id("sy"), destinationId: "venice", name: "Casa Cannaregio", kind: "apartment", url: "", checkIn: a1[6], checkOut: addDays(a1[6], 3), bookingStatus: "saved", notes: "" },
    ],
    activities: [
      { id: id("ac"), destinationId: "munich", date: a1[2], title: L(locale, "Viktualienmarkt och Frauenkirche", "Viktualienmarkt and the Frauenkirche"), time: "16:00", notes: "", url: "", source: "user", refId: "" },
      { id: id("ac"), destinationId: "salzburg", date: a1[3], title: L(locale, "Kvällsvandring genom julmarknaderna", "Evening walk through the Christmas markets"), time: "17:30", notes: "", url: "", source: "booking", refId: "" },
      { id: id("ac"), destinationId: "innsbruck", date: addDays(a1[4], 1), title: L(locale, "Nordkettenbahnen upp till Hafelekar", "Nordkette cable car up to Hafelekar"), time: "10:00", notes: "", url: "", source: "user", refId: "" },
      { id: id("ac"), destinationId: "venice", date: addDays(a1[6], 1), title: L(locale, "Tidig morgon på Rialtomarknaden", "Early morning at the Rialto market"), time: "07:30", notes: "", url: "", source: "user", refId: "" },
    ],
    expenses: [
      { id: id("ex"), amount: locale === "sv" ? 4290 : 375, currency: locale === "sv" ? "SEK" : "EUR", category: "transport", date: s1, description: "Interrail pass", isEstimate: false },
      { id: id("ex"), amount: locale === "sv" ? 1180 : 104, currency: locale === "sv" ? "SEK" : "EUR", category: "accommodation", date: a1[3], description: "Hostel Am Mönchsberg", isEstimate: false },
    ],
    notes: L(locale, "Packa: ullstrumpor, adapter, termos. Kolla om Brennerbanan har banarbete.", "Pack: wool socks, adapter, flask. Check for engineering works on the Brenner line."),
    createdAt: daysAgo(20), updatedAt: hoursAgo(5),
  };

  // 2 · Planning: Iberia next spring (draft-like, no bookings yet).
  const trip2 = {
    id: "trip-iberia",
    name: L(locale, "Iberiska halvön i maj", "Iberia in May"),
    startDate: `${new Date().getFullYear() + 1}-05-08`, originId: "paris", budget: locale === "sv" ? 18000 : 1600, currency: locale === "sv" ? "SEK" : "EUR",
    preferences: ["food", "culture", "coast"], travellers: 2, style: "slow", cover: "seville",
    stops: [
      { d: "bordeaux", n: 2 }, { d: "san-sebastian", n: 3 }, { d: "madrid", n: 2 }, { d: "cordoba", n: 1 }, { d: "seville", n: 3 }, { d: "lisbon", n: 3 },
    ].map((x) => ({ id: id("st"), destinationId: x.d, nights: x.n, note: "" })),
    activities: [], stays: [], bookings: [], trainDetails: [], expenses: [],
    notes: L(locale, "Kolla nattåg Madrid–Lissabon (finns det i år?).", "Check whether there is a Madrid–Lisbon night train this year."),
    createdAt: daysAgo(9), updatedAt: daysAgo(1),
  };

  // 3 · Completed: Balkans & Danube, with journal memories.
  const s3 = daysFromToday(-118);
  const r3 = [{ d: "vienna", n: 2 }, { d: "budapest", n: 3 }, { d: "belgrade", n: 2 }, { d: "sarajevo", n: 2 }, { d: "mostar", n: 1 }, { d: "split", n: 3 }];
  const a3 = arrivals(s3, r3.map((x) => x.n));
  const trip3 = {
    id: "trip-balkans",
    name: L(locale, "Donau & Balkan", "Danube & the Balkans"),
    startDate: s3, originId: "stockholm", budget: locale === "sv" ? 14000 : 1250, currency: locale === "sv" ? "SEK" : "EUR",
    preferences: ["culture", "food", "coast"], travellers: 1, style: "balanced", cover: "mostar",
    stops: r3.map((x) => ({ id: id("st"), destinationId: x.d, nights: x.n, note: "" })),
    trainDetails: [
      { id: id("td"), fromId: "stockholm", toId: "vienna", date: s3, departs: "", arrives: "", operator: "Nightjet / SJ", trainNumber: "", reservation: "booked", bookingRef: "DEMO-NJ-0412" },
    ],
    bookings: [
      booking({ kind: "train", title: L(locale, "Nattåg Hamburg → Wien (liggvagn)", "Night train Hamburg → Vienna (couchette)"), date: s3, reference: "DEMO-NJ-0412", price: locale === "sv" ? 520 : 46, currency: locale === "sv" ? "SEK" : "EUR", provider: "ÖBB Nightjet (demo)", destinationId: "vienna", guests: 1, refId: "night-hamburg-vienna", createdAt: daysAgo(150) }),
    ],
    expenses: [
      { id: id("ex"), amount: locale === "sv" ? 3890 : 340, currency: locale === "sv" ? "SEK" : "EUR", category: "transport", date: s3, description: "Interrail pass", isEstimate: false },
      { id: id("ex"), amount: locale === "sv" ? 4400 : 390, currency: locale === "sv" ? "SEK" : "EUR", category: "accommodation", date: a3[1], description: L(locale, "Boenden (totalt)", "Stays (total)"), isEstimate: false },
      { id: id("ex"), amount: locale === "sv" ? 3100 : 270, currency: locale === "sv" ? "SEK" : "EUR", category: "food", date: a3[2], description: L(locale, "Mat och kaffe", "Food and coffee"), isEstimate: false },
    ],
    journal: [
      { id: id("jn"), date: a3[1], destinationId: "budapest", title: L(locale, "Termalbad i regnet", "Thermal baths in the rain"), text: L(locale, "Széchenyi i ösregn är bättre än i sol. Ångan, schackspelarna, ingen kö.", "Széchenyi in pouring rain beats sunshine. The steam, the chess players, no queue."), photos: ["budapest"], highlight: true, mood: "calm", createdAt: daysAgo(114) },
      { id: id("jn"), date: a3[3], destinationId: "sarajevo", title: L(locale, "Bosniskt kaffe med Elena", "Bosnian coffee with Elena"), text: L(locale, "Lärde mig att sockerbiten ska doppas, inte släppas. Elena skrattade åt mig i tio minuter.", "Learned the sugar cube is dipped, not dropped. Elena laughed at me for ten minutes."), photos: ["sarajevo"], highlight: false, mood: "fun", createdAt: daysAgo(111) },
      { id: id("jn"), date: a3[4], destinationId: "mostar", title: L(locale, "Bron i skymningen", "The bridge at dusk"), text: L(locale, "Tåget från Sarajevo längs Neretva – resans vackraste sträcka. Sedan Stari Most när lamporna tändes.", "The train from Sarajevo along the Neretva – the most beautiful stretch of the trip. Then Stari Most as the lamps came on."), photos: ["mostar"], highlight: true, mood: "wow", createdAt: daysAgo(110) },
      { id: id("jn"), date: a3[5], destinationId: "split", title: L(locale, "Sista morgonen", "Last morning"), text: L(locale, "Simtur före frukost vid Bačvice. Ingen ville åka hem.", "A swim before breakfast at Bačvice. Nobody wanted to go home."), photos: ["split"], highlight: false, mood: "calm", createdAt: daysAgo(108) },
    ],
    createdAt: daysAgo(160), updatedAt: daysAgo(100),
  };

  // 4 · Completed: Nordic summer a year earlier.
  const s4 = daysFromToday(-505);
  const trip4 = {
    id: "trip-nordic",
    name: L(locale, "Fjordar och fjäll", "Fjords and fells"),
    startDate: s4, originId: "stockholm", budget: locale === "sv" ? 9000 : 800, currency: locale === "sv" ? "SEK" : "EUR",
    preferences: ["nature", "mountains", "scenic"], travellers: 1, style: "slow", cover: "flam",
    stops: [{ d: "oslo", n: 2 }, { d: "flam", n: 1 }, { d: "bergen", n: 3 }, { d: "trondheim", n: 1 }].map((x) => ({ id: id("st"), destinationId: x.d, nights: x.n, note: "" })),
    journal: [
      { id: id("jn"), date: addDays(s4, 2), destinationId: "flam", title: L(locale, "Flåmsbanan", "The Flåm Railway"), text: L(locale, "Kjosfossen och huldran som dansar i dimman. Turistigt? Ja. Värt det? Absolut.", "Kjosfossen and the huldra dancing in the spray. Touristy? Yes. Worth it? Absolutely."), photos: ["flam"], highlight: true, mood: "wow", createdAt: daysAgo(503) },
    ],
    createdAt: daysAgo(540), updatedAt: daysAgo(495),
  };

  // 5 · Group trip: summer on the Riviera with friends.
  const s5 = `${new Date().getFullYear() + 1}-06-19`;
  const r5 = [{ d: "nice", n: 3 }, { d: "menton", n: 2 }, { d: "genoa", n: 1 }, { d: "cinqueterre", n: 3 }, { d: "florence", n: 3 }];
  const a5 = arrivals(s5, r5.map((x) => x.n));
  const trip5 = {
    id: "trip-riviera-friends",
    name: L(locale, "Rivieran med gänget", "Riviera with the crew"),
    startDate: s5, originId: "lyon", budget: locale === "sv" ? 52000 : 4600, currency: locale === "sv" ? "SEK" : "EUR",
    preferences: ["coast", "food", "culture"], travellers: 4, style: "balanced", cover: "cinqueterre",
    stops: r5.map((x) => ({ id: id("st"), destinationId: x.d, nights: x.n, note: "" })),
    activities: [
      { id: id("ac"), destinationId: "cinqueterre", date: addDays(a5[3], 1), title: L(locale, "Sentiero Azzurro: Monterosso → Vernazza", "Sentiero Azzurro: Monterosso → Vernazza"), time: "08:00", notes: L(locale, "Godkänd i gruppomröstning", "Approved by group vote"), url: "", source: "group", refId: "" },
    ],
    group: {
      ownerId: ME,
      members: [
        { userId: ME, role: "owner", status: "joined", joinedAt: daysAgo(30) },
        { userId: "maja", role: "editor", status: "joined", joinedAt: daysAgo(29) },
        { userId: "leo", role: "editor", status: "joined", joinedAt: daysAgo(28) },
        { userId: "sofia", role: "viewer", status: "joined", joinedAt: daysAgo(25) },
        { userId: "noah", role: "editor", status: "invited", joinedAt: "" },
      ],
      suggestions: [
        { id: "sg-1", kind: "activity", title: L(locale, "Matlagningskurs i Florens – färsk pasta", "Cooking class in Florence – fresh pasta"), note: L(locale, "Sofia känner en nonna som håller kurs!", "Sofia knows a nonna who runs a class!"), refId: "", destinationId: "florence", byId: "sofia", createdAt: daysAgo(6), votes: { sofia: 1, maja: 1, [ME]: 1 }, status: "open" },
        { id: "sg-2", kind: "destination", title: L(locale, "Byta Genua mot Camogli", "Swap Genoa for Camogli"), note: L(locale, "Mindre stad, bättre bad.", "Smaller town, better swimming."), refId: "genoa", destinationId: "genoa", byId: "maja", createdAt: daysAgo(4), votes: { maja: 1, leo: -1 }, status: "open" },
        { id: "sg-3", kind: "activity", title: L(locale, "Sentiero Azzurro: Monterosso → Vernazza", "Sentiero Azzurro: Monterosso → Vernazza"), note: "", refId: "", destinationId: "cinqueterre", byId: "leo", createdAt: daysAgo(12), votes: { leo: 1, maja: 1, sofia: 1, [ME]: 1 }, status: "added" },
        { id: "sg-4", kind: "gem", title: "Mercato delle Erbe (Bologna)", note: L(locale, "Om vi tar vägen via Bologna hem?", "If we go home via Bologna?"), refId: "mercato-delle-erbe", destinationId: "bologna", byId: "sofia", createdAt: daysAgo(2), votes: { sofia: 1 }, status: "open" },
      ],
      expenses: [
        { id: "gx-1", title: L(locale, "Lägenhet i Nice (handpenning)", "Apartment in Nice (deposit)"), amount: locale === "sv" ? 6400 : 560, paidBy: ME, splitAmong: [ME, "maja", "leo", "sofia"], category: "accommodation", date: daysFromToday(-10), createdAt: daysAgo(10) },
        { id: "gx-2", title: L(locale, "Platsbiljetter Genua → La Spezia", "Seat reservations Genoa → La Spezia"), amount: locale === "sv" ? 480 : 42, paidBy: "leo", splitAmong: [ME, "maja", "leo", "sofia"], category: "transport", date: daysFromToday(-7), createdAt: daysAgo(7) },
        { id: "gx-3", title: L(locale, "Cinque Terre-kort (4 st)", "Cinque Terre cards (x4)"), amount: locale === "sv" ? 1300 : 116, paidBy: "maja", splitAmong: [ME, "maja", "leo", "sofia"], category: "activities", date: daysFromToday(-3), createdAt: daysAgo(3) },
      ],
      messages: [
        { id: "m-1", authorId: ME, text: L(locale, "Okej gänget – Rivieran i juni är bokad i kalendern! Lägg in idéer under Idéer så röstar vi.", "Okay crew – the Riviera in June is in the calendar! Drop ideas under Ideas and we'll vote."), createdAt: daysAgo(30, 18), attachment: null, system: false },
        { id: "m-2", authorId: "maja", text: L(locale, "JAAA. Jag tar med kameran och minst tre baddräkter.", "YESSS. Bringing the camera and at least three swimsuits."), createdAt: daysAgo(29, 19), attachment: null, system: false },
        { id: "m-3", authorId: "leo", text: L(locale, "Jag har kollat: Nice–Menton är 35 min med TER, ingen platsbiljett behövs (ungefärligt, kolla innan).", "Checked: Nice–Menton is ~35 min by TER, no reservation needed (indicative, double-check)."), createdAt: daysAgo(12, 9), attachment: null, system: false },
        { id: "m-4", authorId: "leo", text: "", createdAt: daysAgo(12, 9), attachment: { kind: "destination", id: "menton", title: "Menton", url: "" }, system: false },
        { id: "m-5", authorId: "sofia", text: L(locale, "Om vi åker hem via Bologna MÅSTE vi äta här.", "If we go home via Bologna we MUST eat here."), createdAt: daysAgo(2, 20), attachment: { kind: "gem", id: "mercato-delle-erbe", title: "Mercato delle Erbe", url: "" }, system: false },
        { id: "m-6", authorId: "maja", text: L(locale, "La in Cinque Terre-korten, Swisha/betala tillbaka när ni kan 💸", "Bought the Cinque Terre cards, pay me back whenever 💸"), createdAt: hoursAgo(20), attachment: null, system: false },
      ],
      budgetPerPerson: locale === "sv" ? 13000 : 1150,
      contributions: { [ME]: locale === "sv" ? 2000 : 180, maja: locale === "sv" ? 2000 : 180, leo: locale === "sv" ? 1500 : 130, sofia: 0 },
      settled: [],
      lastReadAt: hoursAgo(26),
    },
    notes: "",
    createdAt: daysAgo(30), updatedAt: hoursAgo(20),
  };

  void now;
  return [trip1, trip5, trip2, trip3, trip4];
}
