/**
 * Curated destination reference data. Coordinates are approximate city-centre / main-station positions.
 * Texts are editorial and deliberately avoid timetable claims. Photos: see photos.ts (Wikimedia Commons, credited).
 */
export type Tag = "city" | "coast" | "mountains" | "culture" | "food" | "nightlife";

export type Destination = {
  id: string;
  name: { sv: string; en: string };
  country: { sv: string; en: string };
  lat: number;
  lon: number;
  tags: Tag[];
  line: { sv: string; en: string };
};

const d = (
  id: string, sv: string, en: string, csv: string, cen: string, lat: number, lon: number, tags: Tag[], lsv: string, len: string,
): Destination => ({ id, name: { sv, en }, country: { sv: csv, en: cen }, lat, lon, tags, line: { sv: lsv, en: len } });

export const destinations: Destination[] = [
  d("stockholm", "Stockholm", "Stockholm", "Sverige", "Sweden", 59.33, 18.059, ["city", "culture", "coast"], "Fjorton öar, kopparhustak och kvällsljus som aldrig riktigt tar slut på sommaren.", "Fourteen islands, copper roofs and summer evening light that never quite ends."),
  d("copenhagen", "Köpenhamn", "Copenhagen", "Danmark", "Denmark", 55.673, 12.565, ["city", "food", "culture"], "Cyklar, kanaler och hamnbad mitt i stan.", "Bicycles, canals and harbour swimming right in the city."),
  d("hamburg", "Hamburg", "Hamburg", "Tyskland", "Germany", 53.553, 10.007, ["city", "nightlife"], "Hamnstad med tegelmagasin och en av Europas mest trafikerade järnvägsknutar.", "A port city of brick warehouses and one of Europe's busiest rail hubs."),
  d("berlin", "Berlin", "Berlin", "Tyskland", "Germany", 52.525, 13.369, ["city", "nightlife", "culture"], "Historia i varje kvarter och ett nattliv som inte frågar när du ska hem.", "History on every block and nightlife that never asks when you're going home."),
  d("amsterdam", "Amsterdam", "Amsterdam", "Nederländerna", "Netherlands", 52.379, 4.9, ["city", "culture"], "Kanaler, smala gavelhus och museer i världsklass.", "Canals, narrow gabled houses and world-class museums."),
  d("bruges", "Brygge", "Bruges", "Belgien", "Belgium", 51.197, 3.217, ["culture"], "En medeltida stadskärna som är lätt att nå som dagstur.", "A medieval old town that's easy to reach as a day trip."),
  d("paris", "Paris", "Paris", "Frankrike", "France", 48.853, 2.349, ["city", "culture", "food"], "Kaféer, boulevarder och sex stora stationer som kopplar ihop halva Europa.", "Cafés, boulevards and six major stations linking half of Europe."),
  d("lyon", "Lyon", "Lyon", "Frankrike", "France", 45.76, 4.836, ["food", "culture"], "Frankrikes matstad, där Rhône och Saône möts.", "France's food capital, where the Rhône meets the Saône."),
  d("nice", "Nice", "Nice", "Frankrike", "France", 43.704, 7.262, ["coast"], "Rivierans ljus och en kustbana med havet utanför fönstret.", "Riviera light and a coastal line with the sea outside the window."),
  d("barcelona", "Barcelona", "Barcelona", "Spanien", "Spain", 41.387, 2.17, ["city", "coast", "nightlife"], "Gaudí, stränder och sena middagar.", "Gaudí, beaches and late dinners."),
  d("seville", "Sevilla", "Seville", "Spanien", "Spain", 37.389, -5.984, ["culture", "food"], "Apelsinträd, flamenco och värme långt in på natten.", "Orange trees, flamenco and warmth long into the night."),
  d("lisbon", "Lissabon", "Lisbon", "Portugal", "Portugal", 38.722, -9.139, ["city", "coast", "food"], "Sju kullar, kakelfasader och spårvagnar som klättrar.", "Seven hills, tiled façades and climbing trams."),
  d("porto", "Porto", "Porto", "Portugal", "Portugal", 41.15, -8.611, ["city", "food"], "Portvin, Douro-floden och en järnvägsstation klädd i blått kakel.", "Port wine, the Douro and a station lined with blue tiles."),
  d("lauterbrunnen", "Lauterbrunnen", "Lauterbrunnen", "Schweiz", "Switzerland", 46.593, 7.909, ["mountains"], "En dal av vattenfall och lodräta klippväggar, en kort tågresa från Interlaken.", "A valley of waterfalls and sheer cliffs, a short train ride from Interlaken."),
  d("lucerne", "Luzern", "Lucerne", "Schweiz", "Switzerland", 47.05, 8.309, ["mountains", "culture"], "Träbro, sjö och berg runt hela horisonten.", "A wooden bridge, a lake and mountains on every horizon."),
  d("munich", "München", "Munich", "Tyskland", "Germany", 48.14, 11.558, ["city", "food"], "Ölträdgårdar och porten till Alperna.", "Beer gardens and the gateway to the Alps."),
  d("salzburg", "Salzburg", "Salzburg", "Österrike", "Austria", 47.8, 13.045, ["culture", "mountains"], "Barockkupoler och berg precis bakom stadens tak.", "Baroque domes with mountains right behind the rooftops."),
  d("hallstatt", "Hallstatt", "Hallstatt", "Österrike", "Austria", 47.562, 13.649, ["mountains"], "Byn vid sjön – stationen ligger på andra sidan vattnet, och båten tar dig över.", "The lakeside village – the station sits across the water and a ferry takes you over."),
  d("vienna", "Wien", "Vienna", "Österrike", "Austria", 48.208, 16.373, ["city", "culture"], "Kaffehus, palats och ett av Europas viktigaste nattågsnav.", "Coffee houses, palaces and one of Europe's key night-train hubs."),
  d("prague", "Prag", "Prague", "Tjeckien", "Czechia", 50.083, 14.42, ["city", "culture", "nightlife"], "Hundra spiror, Karlsbron i gryningen och billig öl.", "A hundred spires, Charles Bridge at dawn and cheap beer."),
  d("krakow", "Kraków", "Kraków", "Polen", "Poland", 50.064, 19.945, ["culture", "nightlife"], "Ett av Europas största medeltida torg och ett livligt studentliv.", "One of Europe's largest medieval squares and lively student life."),
  d("budapest", "Budapest", "Budapest", "Ungern", "Hungary", 47.498, 19.04, ["city", "nightlife", "culture"], "Termalbad, ruinbarer och Donau genom staden.", "Thermal baths, ruin bars and the Danube through the city."),
  d("ljubljana", "Ljubljana", "Ljubljana", "Slovenien", "Slovenia", 46.056, 14.506, ["culture"], "En liten, grön huvudstad längs en lugn flod.", "A small, green capital along a calm river."),
  d("zagreb", "Zagreb", "Zagreb", "Kroatien", "Croatia", 45.815, 15.982, ["city", "culture"], "Kaféliv och österrikisk-ungersk arkitektur.", "Café culture and Austro-Hungarian architecture."),
  d("split", "Split", "Split", "Kroatien", "Croatia", 43.508, 16.44, ["coast"], "En stad byggd inuti ett romerskt palats vid Adriatiska havet.", "A city built inside a Roman palace on the Adriatic."),
  d("venice", "Venedig", "Venice", "Italien", "Italy", 45.438, 12.336, ["culture", "coast"], "Du kliver av tåget och står vid Canal Grande.", "Step off the train and you're on the Grand Canal."),
  d("florence", "Florens", "Florence", "Italien", "Italy", 43.769, 11.256, ["culture", "food"], "Renässansen i en stad du kan gå igenom på en eftermiddag.", "The Renaissance in a city you can cross in an afternoon."),
  d("cinqueterre", "Cinque Terre", "Cinque Terre", "Italien", "Italy", 44.107, 9.729, ["coast"], "Fem färgglada byar vid klipporna, sammanbundna av regionaltåg.", "Five colourful cliffside villages linked by regional trains."),
  d("rome", "Rom", "Rome", "Italien", "Italy", 41.902, 12.496, ["city", "culture", "food"], "Två tusen år av historia mellan pizzerior och piazzor.", "Two thousand years of history between pizzerias and piazzas."),
  d("naples", "Neapel", "Naples", "Italien", "Italy", 40.852, 14.268, ["food", "coast"], "Pizzans hemstad, med Vesuvius och Amalfikusten runt hörnet.", "The home of pizza, with Vesuvius and the Amalfi Coast nearby."),
];

export const destinationById = Object.fromEntries(destinations.map((x) => [x.id, x])) as Record<string, Destination>;
