/**
 * Curated example journeys (On The Rail). Each is an ordered list of stops with suggested nights.
 * Legs are evaluated by the same rail provider as everything else: sections without a known rail
 * connection (buses, ferries) are shown as estimated, never as train journeys.
 */
export type JourneyStyle = "coast" | "culture" | "nature" | "cities" | "slow" | "firstTime" | "adventure" | "food";

export type Journey = {
  id: string;
  title: { sv: string; en: string };
  intro: { sv: string; en: string };
  cover: string; // photo id – always one of the journey's own stops
  style: JourneyStyle[];
  stops: { id: string; nights: number }[];
  /** Honest notes about the route, e.g. bus sections. */
  note?: { sv: string; en: string };
};

export const journeys: Journey[] = [
  {
    id: "mediterranean-escape",
    title: { sv: "Medelhavsflykten", en: "Mediterranean Escape" },
    intro: {
      sv: "Från Barcelonas kvarter längs Provence och Rivieran till Cinque Terres klippbyar – havet utanför fönstret större delen av vägen.",
      en: "From Barcelona's neighbourhoods along Provence and the Riviera to the cliff villages of Cinque Terre – the sea outside the window most of the way.",
    },
    cover: "cinqueterre",
    style: ["coast", "food"],
    stops: [{ id: "barcelona", nights: 3 }, { id: "arles", nights: 2 }, { id: "marseille", nights: 2 }, { id: "nice", nights: 3 }, { id: "cinqueterre", nights: 3 }],
  },
  {
    id: "iberian-adventure",
    title: { sv: "Den iberiska resan", en: "The Iberian Adventure" },
    intro: {
      sv: "Spaniens snabbtåg binder ihop Barcelona, Madrid och Andalusien. Paella, Prado, Mezquitan och flamenco i Sevilla.",
      en: "Spain's high-speed trains link Barcelona, Madrid and Andalusia. Paella, the Prado, the Mezquita and flamenco in Seville.",
    },
    cover: "seville",
    style: ["culture", "food"],
    stops: [{ id: "barcelona", nights: 3 }, { id: "valencia", nights: 2 }, { id: "madrid", nights: 3 }, { id: "cordoba", nights: 1 }, { id: "seville", nights: 3 }, { id: "malaga", nights: 2 }],
  },
  {
    id: "atlantic-coastline",
    title: { sv: "Atlantkusten", en: "Atlantic Coastline" },
    intro: {
      sv: "Pilgrimsstaden Santiago, portvin i Porto, Lissabons spårvagnar och Algarves klippor – längs Europas västligaste kust.",
      en: "Pilgrim Santiago, port wine in Porto, Lisbon's trams and the Algarve's cliffs – along Europe's westernmost coast.",
    },
    cover: "porto",
    style: ["coast", "food"],
    stops: [{ id: "santiago", nights: 2 }, { id: "porto", nights: 3 }, { id: "coimbra", nights: 2 }, { id: "lisbon", nights: 3 }, { id: "sintra", nights: 1 }, { id: "lagos", nights: 3 }],
  },
  {
    id: "adriatic-discovery",
    title: { sv: "Adriatiska upptäckter", en: "Adriatic Discovery" },
    intro: {
      sv: "Venedig, kaféstaden Trieste, gröna Ljubljana och Zagreb – sedan nattåget ner mot Split och havet.",
      en: "Venice, café-loving Trieste, green Ljubljana and Zagreb – then the train down to Split and the sea.",
    },
    cover: "split",
    style: ["coast", "culture"],
    stops: [{ id: "venice", nights: 2 }, { id: "trieste", nights: 2 }, { id: "ljubljana", nights: 2 }, { id: "bled", nights: 1 }, { id: "zagreb", nights: 2 }, { id: "split", nights: 3 }],
  },
  {
    id: "alpine-grand-tour",
    title: { sv: "Den stora alpresan", en: "Alpine Grand Tour" },
    intro: {
      sv: "Sjöar och glaciärer i Schweiz, Tyrolens dalar och Salzkammerguts speglande vatten – Europas vackraste tågsträckor på rad.",
      en: "Swiss lakes and glaciers, Tyrolean valleys and the mirror-still water of the Salzkammergut – Europe's most beautiful lines in a row.",
    },
    cover: "lucerne",
    style: ["nature", "slow"],
    stops: [{ id: "lucerne", nights: 2 }, { id: "interlaken", nights: 3 }, { id: "zurich", nights: 1 }, { id: "innsbruck", nights: 2 }, { id: "salzburg", nights: 2 }, { id: "hallstatt", nights: 2 }],
  },
  {
    id: "western-classics",
    title: { sv: "Västeuropas klassiker", en: "Western Europe Classics" },
    intro: {
      sv: "Eurostar under kanalen, Paris boulevarder, Brygges kanaler och Amsterdams gavelhus – den klassiska första tågresan.",
      en: "The Eurostar under the Channel, Paris boulevards, Bruges canals and Amsterdam's gabled houses – the classic first rail trip.",
    },
    cover: "paris",
    style: ["cities", "culture", "firstTime"],
    stops: [{ id: "london", nights: 3 }, { id: "paris", nights: 3 }, { id: "brussels", nights: 1 }, { id: "bruges", nights: 2 }, { id: "amsterdam", nights: 3 }],
  },
  {
    id: "balkan-route",
    title: { sv: "Balkanrutten", en: "The Balkan Route" },
    intro: {
      sv: "Ljubljana och Zagreb med tåg, sedan Sarajevos basarer och den gamla bron i Mostar – en resa genom historia och berg.",
      en: "Ljubljana and Zagreb by train, then Sarajevo's bazaars and the Old Bridge in Mostar – a journey through history and mountains.",
    },
    cover: "mostar",
    style: ["adventure", "culture"],
    stops: [{ id: "ljubljana", nights: 2 }, { id: "zagreb", nights: 2 }, { id: "sarajevo", nights: 3 }, { id: "mostar", nights: 2 }],
    note: {
      sv: "Zagreb–Sarajevo har i dag ingen känd tågförbindelse i vårt nät – räkna med buss på den sträckan. Sarajevo–Mostar går med tåg.",
      en: "Zagreb–Sarajevo has no known rail connection in our network today – expect a bus on that section. Sarajevo–Mostar is by train.",
    },
  },
  {
    id: "hidden-central-europe",
    title: { sv: "Det okända Centraleuropa", en: "Hidden Central Europe" },
    intro: {
      sv: "Bachs Leipzig, barocka Dresden, silverstaden Kutná Hora, Olomouc och Brno – städerna du inte trängs med turister i.",
      en: "Bach's Leipzig, Baroque Dresden, the silver town of Kutná Hora, Olomouc and Brno – cities without the crowds.",
    },
    cover: "olomouc",
    style: ["culture", "slow"],
    stops: [{ id: "leipzig", nights: 2 }, { id: "dresden", nights: 2 }, { id: "kutna-hora", nights: 1 }, { id: "olomouc", nights: 2 }, { id: "brno", nights: 2 }, { id: "bratislava", nights: 2 }],
  },
  {
    id: "italian-summer",
    title: { sv: "Italiensk sommar", en: "Italian Summer" },
    intro: {
      sv: "Milano, Verona och Venedig i norr, Bologna och Florens i mitten och sist Rom och Neapel – Italien med snabbtåg.",
      en: "Milan, Verona and Venice in the north, Bologna and Florence in the middle, then Rome and Naples – Italy by fast train.",
    },
    cover: "florence",
    style: ["food", "culture", "cities"],
    stops: [{ id: "milan", nights: 2 }, { id: "verona", nights: 2 }, { id: "venice", nights: 2 }, { id: "bologna", nights: 2 }, { id: "florence", nights: 3 }, { id: "rome", nights: 3 }, { id: "naples", nights: 2 }],
  },
  {
    id: "eastern-uncovered",
    title: { sv: "Östeuropa på riktigt", en: "Eastern Europe Uncovered" },
    intro: {
      sv: "Kraków och Warszawa, Vilnius barock, Rigas jugend och Tallinns medeltid – upp genom Baltikum med tåg.",
      en: "Kraków and Warsaw, Baroque Vilnius, Riga's art nouveau and medieval Tallinn – north through the Baltics by train.",
    },
    cover: "riga",
    style: ["cities", "culture", "adventure"],
    stops: [{ id: "krakow", nights: 3 }, { id: "warsaw", nights: 2 }, { id: "vilnius", nights: 3 }, { id: "riga", nights: 2 }, { id: "tallinn", nights: 3 }],
  },
  {
    id: "slow-railway",
    title: { sv: "Den långsamma tågresan", en: "The Slow Railway Journey" },
    intro: {
      sv: "Bergensbanan över fjället, Flåmsbana ner i fjorden och gott om nätter att stanna. En resa där själva tåget är målet.",
      en: "The Bergen Line over the mountains, the Flåm Railway down to the fjord and plenty of nights to stay. A trip where the train is the point.",
    },
    cover: "flam",
    style: ["slow", "nature"],
    stops: [{ id: "oslo", nights: 3 }, { id: "flam", nights: 3 }, { id: "bergen", nights: 4 }],
  },
  {
    id: "great-cities",
    title: { sv: "Europas stora städer", en: "Europe's Great Cities" },
    intro: {
      sv: "Paris, Berlin, Prag, Wien och Budapest – fem huvudstäder med snabba tåg emellan och mer att se än du hinner.",
      en: "Paris, Berlin, Prague, Vienna and Budapest – five capitals with fast trains between them and more to see than you'll have time for.",
    },
    cover: "prague",
    style: ["cities", "culture"],
    stops: [{ id: "paris", nights: 3 }, { id: "berlin", nights: 3 }, { id: "prague", nights: 3 }, { id: "vienna", nights: 3 }, { id: "budapest", nights: 2 }],
  },
  {
    id: "first-interrail",
    title: { sv: "Första Interrail-resan", en: "Your First Interrail" },
    intro: {
      sv: "En vecka, korta resdagar och tre städer som är lätta att älska: Köpenhamn, Hamburg och Berlin.",
      en: "One week, short travel days and three easy-to-love cities: Copenhagen, Hamburg and Berlin.",
    },
    cover: "copenhagen",
    style: ["firstTime", "cities"],
    stops: [{ id: "copenhagen", nights: 2 }, { id: "hamburg", nights: 2 }, { id: "berlin", nights: 3 }],
  },
  {
    id: "nordic-classics",
    title: { sv: "Nordens klassiker", en: "Nordic Classics" },
    intro: {
      sv: "Köpenhamn, Göteborgs skärgård, Oslo vid fjorden och Bergen – Skandinavien längs västkusten.",
      en: "Copenhagen, Gothenburg's archipelago, Oslo on its fjord and Bergen – Scandinavia along the west coast.",
    },
    cover: "bergen",
    style: ["nature", "cities"],
    stops: [{ id: "copenhagen", nights: 3 }, { id: "gothenburg", nights: 2 }, { id: "oslo", nights: 2 }, { id: "bergen", nights: 3 }],
  },
  {
    id: "british-isles",
    title: { sv: "Genom Storbritannien", en: "Across Britain" },
    intro: {
      sv: "London, York med sin domkyrka, Edinburghs borg och Inverness vid högländernas port – hela vägen med tåg.",
      en: "London, York and its Minster, Edinburgh's castle and Inverness at the gateway to the Highlands – all the way by train.",
    },
    cover: "edinburgh",
    style: ["culture", "nature"],
    stops: [{ id: "london", nights: 3 }, { id: "york", nights: 2 }, { id: "edinburgh", nights: 3 }, { id: "inverness", nights: 2 }],
  },
  {
    id: "south-to-sicily",
    title: { sv: "Söderut mot Sicilien", en: "South to Sicily" },
    intro: {
      sv: "Från Rom och Neapel med nattåget över Messinasundet – tåget åker faktiskt på färjan – till Palermo och Taormina.",
      en: "From Rome and Naples on the night train across the Strait of Messina – the train really rides the ferry – to Palermo and Taormina.",
    },
    cover: "taormina",
    style: ["coast", "food", "adventure"],
    stops: [{ id: "rome", nights: 2 }, { id: "naples", nights: 2 }, { id: "palermo", nights: 3 }, { id: "taormina", nights: 3 }],
  },
  // Dec 2026: journeys through the newly added destinations. Intros only restate the places' own descriptions.
  {
    id: "along-the-danube",
    title: { sv: "Längs Donau", en: "Along the Danube" },
    intro: {
      sv: "Från Regensburgs medeltida stenbro via trefloddsstaden Passau och Linz till Wien, Bratislava och Budapest – sex städer vid samma flod.",
      en: "From Regensburg's medieval stone bridge via Passau, the City of Three Rivers, and Linz to Vienna, Bratislava and Budapest – six cities on the same river.",
    },
    cover: "passau",
    style: ["culture", "slow"],
    stops: [{ id: "regensburg", nights: 2 }, { id: "passau", nights: 1 }, { id: "linz", nights: 1 }, { id: "vienna", nights: 3 }, { id: "bratislava", nights: 1 }, { id: "budapest", nights: 3 }],
  },
  {
    id: "madrid-to-the-med",
    title: { sv: "Från Madrid till Medelhavet", en: "From Madrid to the Mediterranean" },
    intro: {
      sv: "Prado och Madrids nattliv, Cuencas gamla stad på en smal klippa, paella i Valencia och Medelhavshamnen Alicante under borgen Santa Bárbara.",
      en: "The Prado and Madrid's nightlife, Cuenca's old town on a narrow escarpment, paella in Valencia and the Mediterranean port of Alicante beneath Santa Bárbara Castle.",
    },
    cover: "alicante",
    style: ["culture", "coast", "food"],
    stops: [{ id: "madrid", nights: 3 }, { id: "cuenca", nights: 1 }, { id: "valencia", nights: 3 }, { id: "alicante", nights: 2 }],
  },
  {
    id: "ireland-by-rail",
    title: { sv: "Irland på räls", en: "Ireland by Rail" },
    intro: {
      sv: "Hamnstaden Belfast vid floden Lagan, Dublins georgianska torg, matstaden Cork och sjöarna i Killarney nationalpark.",
      en: "The port city of Belfast on the River Lagan, Dublin's Georgian squares, food-loving Cork and the lakes of Killarney National Park.",
    },
    cover: "killarney",
    style: ["nature", "culture"],
    stops: [{ id: "belfast", nights: 2 }, { id: "dublin", nights: 3 }, { id: "cork", nights: 2 }, { id: "killarney", nights: 2 }],
  },
  {
    id: "north-to-the-arctic",
    title: { sv: "Norrut mot polcirkeln", en: "North to the Arctic Circle" },
    intro: {
      sv: "Från Oslo via OS-staden Lillehammer till Nidarosdomen i Trondheim – sedan vidare till Bodø, norr om polcirkeln, med midnattssol i början av sommaren.",
      en: "From Oslo via the Olympic town of Lillehammer to Nidaros Cathedral in Trondheim – then on to Bodø, north of the Arctic Circle, with midnight sun in early summer.",
    },
    cover: "bodo",
    style: ["nature", "adventure", "slow"],
    stops: [{ id: "oslo", nights: 2 }, { id: "lillehammer", nights: 1 }, { id: "trondheim", nights: 2 }, { id: "bodo", nights: 3 }],
    note: {
      sv: "Trondheim–Bodø är en lång sträcka där det även går nattåg – ofta inte varje dag och med platsbokning. Kontrollera trafikdagarna.",
      en: "Trondheim–Bodø is a long stretch that also has a night train – often not daily and with a seat reservation. Check the operating days.",
    },
  },
  {
    id: "into-the-carpathians",
    title: { sv: "In i Karpaterna", en: "Into the Carpathians" },
    intro: {
      sv: "Från Bukarest upp till bergsorten Sinaia och slottet Peleș, Brașovs medeltida torg under Karpaterna och Sibius hus med ögon i taket.",
      en: "From Bucharest up to the mountain resort of Sinaia and Peleș Castle, Brașov's medieval square beneath the Carpathians and the houses of Sibiu with eyes in their roofs.",
    },
    cover: "sinaia",
    style: ["nature", "culture"],
    stops: [{ id: "bucharest", nights: 2 }, { id: "sinaia", nights: 2 }, { id: "brasov", nights: 3 }, { id: "sibiu", nights: 2 }],
  },
  {
    id: "around-bologna",
    title: { sv: "Städerna kring Bologna", en: "The Cities Around Bologna" },
    intro: {
      sv: "Domen i Modena, Bolognas arkader och matkök, Castello Estense i Ferrara, Giottos fresker i Padua – och sist Venedig. Korta tågresor hela vägen.",
      en: "Modena's cathedral, Bologna's arcades and kitchen, Castello Estense in Ferrara, Giotto's frescoes in Padua – and Venice to finish. Short train rides all the way.",
    },
    cover: "ferrara",
    style: ["food", "culture", "firstTime"],
    stops: [{ id: "modena", nights: 2 }, { id: "bologna", nights: 3 }, { id: "ferrara", nights: 1 }, { id: "padua", nights: 2 }, { id: "venice", nights: 2 }],
  },
];

export const journeyById: Record<string, Journey> = Object.fromEntries(journeys.map((j) => [j.id, j]));
