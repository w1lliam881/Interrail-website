import type { DemoUser } from "../types";

/**
 * Fictional demo community. Every person here is invented for the demo – names, bios and travel histories.
 * Avatars are monograms (no stock portraits of real people).
 */
export const ME = "me";

export const users: DemoUser[] = [
  {
    id: ME, handle: "alex.onrails", name: "Alex Berg", color: "#c4452d", homeCity: "stockholm", cc: "SE",
    bio: { sv: "Planerar hellre en tågresa än en flygresa. Samlar stationskaféer och fönsterplatser.", en: "Would rather plan a train trip than a flight. Collects station cafés and window seats." },
    interests: ["mountains", "food", "scenic", "culture"], countries: [], cities: [], railJourneys: 0,
    followers: 128, following: 0, achievements: [], cover: "hero-landwasser", recommends: [], friend: false,
  },
  {
    id: "maja", handle: "majalundh", name: "Maja Lundh", color: "#b8573a", homeCity: "gothenburg", cc: "SE",
    bio: { sv: "Fotograf från Göteborg. Jagar morgonljus, kalla bad och små bagerier. Har åkt nattåg till sex länder.", en: "Photographer from Gothenburg. Chases morning light, cold swims and tiny bakeries. Night-trained into six countries." },
    interests: ["coast", "nature", "food"], countries: ["SE", "NO", "DK", "DE", "AT", "IT", "HR", "SI", "CH"], cities: ["oslo", "bergen", "copenhagen", "hamburg", "munich", "vienna", "ljubljana", "bled", "split", "venice", "zermatt"],
    railJourneys: 41, followers: 2380, following: 312, achievements: ["first-interrail", "five-countries", "night-train", "gem-hunter", "alpine"], cover: "bled",
    recommends: ["gem:vintgar-gorge", "dest:bled", "gem:bergen-fish-market-cafe"], friend: true,
  },
  {
    id: "leo", handle: "leo.rails", name: "Leo Andersson", color: "#4d6f8c", homeCity: "malmo", cc: "SE",
    bio: { sv: "Tågnörd med Excel-ark för allt. Vet vilken vagn som stannar närmast utgången i Basel.", en: "Rail nerd with a spreadsheet for everything. Knows which carriage stops closest to the exit in Basel." },
    interests: ["scenic", "mountains", "city"], countries: ["SE", "DK", "DE", "CH", "AT", "IT", "FR", "NL", "BE"], cities: ["copenhagen", "hamburg", "berlin", "basel", "zurich", "chur", "st-moritz", "milan", "paris", "amsterdam", "brussels"],
    railJourneys: 87, followers: 5120, following: 140, achievements: ["first-interrail", "five-countries", "night-train", "alpine", "ten-cities"], cover: "st-moritz",
    recommends: ["gem:bernina-window", "dest:chur", "gem:landwasser-viewpoint"], friend: true,
  },
  {
    id: "sofia", handle: "sofiaeats", name: "Sofia Marino", color: "#8a6a3d", homeCity: "bologna", cc: "IT",
    bio: { sv: "Matskribent från Bologna. Reser för en enda maträtt och stannar för människorna.", en: "Food writer from Bologna. Travels for a single dish and stays for the people." },
    interests: ["food", "culture", "city"], countries: ["IT", "FR", "ES", "PT", "GR", "AT"], cities: ["bologna", "parma", "florence", "naples", "lyon", "san-sebastian", "lisbon", "porto", "athens", "vienna"],
    railJourneys: 33, followers: 8740, following: 501, achievements: ["first-interrail", "five-countries", "ten-cities", "storyteller"], cover: "bologna",
    recommends: ["gem:mercato-delle-erbe", "dest:parma", "gem:san-sebastian-pintxos"], friend: true,
  },
  {
    id: "noah", handle: "noah.outdoors", name: "Noah Keller", color: "#3d7a52", homeCity: "zurich", cc: "CH",
    bio: { sv: "Vandrare från Zürich. Tar tåget till leden och leden till nästa tåg.", en: "Hiker from Zurich. Takes the train to the trail and the trail to the next train." },
    interests: ["mountains", "nature", "scenic"], countries: ["CH", "AT", "IT", "FR", "DE", "NO", "SI"], cities: ["zurich", "lucerne", "interlaken", "lauterbrunnen", "zermatt", "chamonix", "innsbruck", "bolzano", "bled", "flam"],
    railJourneys: 58, followers: 3310, following: 220, achievements: ["first-interrail", "five-countries", "alpine", "gem-hunter", "slow-traveller"], cover: "lauterbrunnen",
    recommends: ["gem:oeschinen-lake", "dest:lauterbrunnen", "gem:seceda-ridge"], friend: true,
  },
  {
    id: "ines", handle: "ines.slowtravel", name: "Inês Carvalho", color: "#6b4a6e", homeCity: "porto", cc: "PT",
    bio: { sv: "Långsam resenär från Porto. Max två städer i veckan, alltid med en bok och en termos.", en: "Slow traveller from Porto. Two towns a week, tops – always with a book and a flask." },
    interests: ["coast", "culture", "food"], countries: ["PT", "ES", "FR", "IT"], cities: ["porto", "coimbra", "lisbon", "sintra", "aveiro", "salamanca", "san-sebastian", "bordeaux"],
    railJourneys: 26, followers: 1904, following: 380, achievements: ["first-interrail", "slow-traveller", "storyteller"], cover: "porto",
    recommends: ["gem:aveiro-moliceiros", "dest:coimbra", "gem:sintra-capuchos"], friend: false,
  },
  {
    id: "jonas", handle: "jonas.nighttrain", name: "Jonas Weber", color: "#2f4b6b", homeCity: "hamburg", cc: "DE",
    bio: { sv: "Lever för nattåg. Har sovit i liggvagn mellan tolv huvudstäder och recenserar frukostboxarna.", en: "Lives for night trains. Has slept in couchettes between twelve capitals and reviews the breakfast boxes." },
    interests: ["city", "nightlife", "scenic"], countries: ["DE", "AT", "HU", "RO", "PL", "CZ", "SK", "HR", "IT", "NL", "BE", "SE"], cities: ["hamburg", "berlin", "vienna", "budapest", "bucharest", "krakow", "prague", "bratislava", "zagreb", "rome", "amsterdam", "stockholm"],
    railJourneys: 112, followers: 12450, following: 98, achievements: ["first-interrail", "five-countries", "night-train", "ten-cities"], cover: "budapest",
    recommends: ["dest:budapest", "gem:danube-bend", "dest:krakow"], friend: false,
  },
  {
    id: "amelie", handle: "amelie.carnets", name: "Amélie Dubois", color: "#a0466b", homeCity: "lyon", cc: "FR",
    bio: { sv: "Illustratör från Lyon. Ritar skissböcker på tåg och delar dem stationsvis.", en: "Illustrator from Lyon. Draws sketchbooks on trains and shares them station by station." },
    interests: ["culture", "food", "coast"], countries: ["FR", "CH", "IT", "ES", "BE"], cities: ["lyon", "annecy", "nice", "menton", "arles", "avignon", "marseille", "geneva", "turin", "girona"],
    railJourneys: 37, followers: 6720, following: 440, achievements: ["first-interrail", "five-countries", "storyteller"], cover: "annecy",
    recommends: ["gem:annecy-lake-swim", "dest:arles", "gem:menton-old-town-stairs"], friend: true,
  },
  {
    id: "tomas", handle: "tomas.east", name: "Tomáš Novák", color: "#5b6b2f", homeCity: "prague", cc: "CZ",
    bio: { sv: "Från Prag, hemma i Centraleuropa. Visar gärna städerna mellan de stora städerna.", en: "From Prague, at home in Central Europe. Happy to show you the towns between the big cities." },
    interests: ["culture", "food", "city"], countries: ["CZ", "SK", "PL", "AT", "HU", "SI", "HR", "DE"], cities: ["prague", "cesky-krumlov", "olomouc", "kutna-hora", "krakow", "wroclaw", "bratislava", "vienna", "ljubljana"],
    railJourneys: 49, followers: 2990, following: 260, achievements: ["first-interrail", "five-countries", "ten-cities", "gem-hunter"], cover: "cesky-krumlov",
    recommends: ["dest:olomouc", "gem:kutna-hora-bone-chapel", "dest:cesky-krumlov"], friend: false,
  },
  {
    id: "elena", handle: "elena.balkans", name: "Elena Petrović", color: "#7a3b2e", homeCity: "belgrade", cc: "RS",
    bio: { sv: "Från Belgrad. Skriver om Balkans långsamma tåg, kaffekultur och de bästa bergsvägarna.", en: "From Belgrade. Writes about the Balkans' slow trains, coffee culture and the best mountain lines." },
    interests: ["culture", "nature", "food"], countries: ["RS", "BA", "HR", "ME", "MK", "BG", "RO", "SI", "GR"], cities: ["belgrade", "novi-sad", "sarajevo", "mostar", "split", "zagreb", "skopje", "sofia", "plovdiv", "thessaloniki"],
    railJourneys: 44, followers: 4105, following: 350, achievements: ["first-interrail", "five-countries", "ten-cities", "slow-traveller"], cover: "mostar",
    recommends: ["dest:mostar", "gem:sarajevo-coffee", "dest:plovdiv"], friend: false,
  },
  {
    id: "freya", handle: "freya.north", name: "Freya Nilsen", color: "#3b5f6b", homeCity: "bergen", cc: "NO",
    bio: { sv: "Fjällguide från Bergen. Norrsken, fjordar och Nordlandsbanan – i den ordningen.", en: "Mountain guide from Bergen. Northern lights, fjords and the Nordland Line – in that order." },
    interests: ["nature", "mountains", "scenic"], countries: ["NO", "SE", "FI", "DK", "IS"], cities: ["bergen", "flam", "oslo", "trondheim", "narvik", "abisko", "kiruna", "helsinki", "stockholm"],
    railJourneys: 52, followers: 7020, following: 190, achievements: ["first-interrail", "five-countries", "night-train", "alpine", "gem-hunter"], cover: "flam",
    recommends: ["gem:abisko-aurora", "dest:flam", "gem:bergen-fish-market-cafe"], friend: true,
  },
  {
    id: "luca", handle: "luca.firstrail", name: "Luca Romano", color: "#9c6b1f", homeCity: "milan", cc: "IT",
    bio: { sv: "Nitton år, första Interrail i somras. Delar allt jag lärde mig den hårda vägen.", en: "Nineteen, first Interrail last summer. Sharing everything I learned the hard way." },
    interests: ["nightlife", "city", "coast"], countries: ["IT", "AT", "DE", "CZ", "HU", "HR"], cities: ["milan", "verona", "venice", "vienna", "prague", "budapest", "split", "munich"],
    railJourneys: 14, followers: 860, following: 610, achievements: ["first-interrail", "five-countries"], cover: "verona",
    recommends: ["dest:verona", "gem:lake-garda-lido", "dest:split"], friend: false,
  },
];

export const userById: Record<string, DemoUser> = Object.fromEntries(users.map((u) => [u.id, u]));
export const friends = users.filter((u) => u.friend);
