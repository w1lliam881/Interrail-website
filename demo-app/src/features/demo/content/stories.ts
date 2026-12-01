import type { Story } from "../types";
import { daysAgo } from "../time";

/**
 * Editorial travel stories by the fictional demo users. Each follows a route that can become a trip.
 * Rail times in the text are approximate ("about", "around") – never timetables.
 */
const l = (sv: string, en: string) => ({ sv, en });

export const stories: Story[] = [
  {
    id: "s-alps-slowly",
    authorId: "noah",
    title: l("Alperna, långsamt", "The Alps, slowly"),
    dek: l("Fem dagar från Zürich till Tirano med regionaltåg, vandringskängor och inga reservationer.", "Five days from Zurich to Tirano by regional train, hiking boots and no reservations."),
    cover: "hero-landwasser",
    minutes: 7,
    chapters: [
      {
        heading: l("Luzern: sjön först", "Lucerne: the lake first"),
        body: l(
          "Vi började med båten i stället för tåget. Det är det långsammaste sättet att lämna Luzern och det enda rätta. Hjulångaren tuffade ut förbi Kapellbron medan staden fortfarande vaknade, och Pilatus låg med molnhatt på andra sidan vattnet. Vi hade inga platsbiljetter, ingen plan för lunchen och bara en regel för veckan: ta aldrig det snabbaste tåget om det finns ett långsammare med bättre utsikt. Det visade sig vara en ganska bra regel.",
          "We started with the boat instead of the train. It is the slowest way to leave Lucerne and the only right one. The paddle steamer chugged out past the Chapel Bridge while the town was still waking, Pilatus wearing a cap of cloud across the water. We had no seat reservations, no plan for lunch and one rule for the week: never take the fastest train if there's a slower one with a better view. It turned out to be a rather good rule.",
        ),
        photo: "lucerne",
        destinationId: "lucerne",
      },
      {
        heading: l("Chur: grinden till Graubünden", "Chur: the gate to Graubünden"),
        body: l(
          "Albulabanan börjar här, i Schweiz äldsta stad, där tågen plötsligt blir röda och smalspåriga. Vi sov en natt i gamla stan och tog morgontåget söderut. Strax före Filisur svänger tåget ut på Landwasserviadukten och kör rakt in i bergväggen – håll utkik, det går fort. Efter Bergün slingrar sig spåret i spiraltunnlar så att du ser samma kyrktorn tre gånger från olika höjd. Ingen i vagnen pratade under den biten.",
          "The Albula line starts here, in Switzerland's oldest town, where the trains suddenly turn red and narrow-gauge. We slept a night in the old town and took the morning train south. Just before Filisur the train swings onto the Landwasser Viaduct and runs straight into the cliff – keep watching, it's quick. After Bergün the track loops through spiral tunnels so you see the same church tower three times from different heights. Nobody in the carriage spoke during that stretch.",
        ),
        photo: "chur",
        destinationId: "chur",
      },
      {
        heading: l("St. Moritz till Tirano", "St. Moritz to Tirano"),
        body: l(
          "Från glaciärer till palmer på ungefär två och en halv timme. Berninabanan är ett geografiprov i fönsterformat: Lago Bianco i blått och vitt, Alp Grüm med glaciären hängande ovanför, sedan hårnålskurvor ner genom lärkskog. Vid Brusio går spåret i en hel cirkel på en stenviadukt, och strax därefter rullar tåget rakt genom gatorna i Tirano. Vi åt pizzoccheri på torget och kände oss som om vi korsat en kontinent, inte en gräns.",
          "From glaciers to palm trees in about two and a half hours. The Bernina line is a geography exam in window format: Lago Bianco in blue and white, Alp Grüm with the glacier hanging above, then hairpin bends down through larch forest. At Brusio the track turns a full circle on a stone viaduct, and soon after the train rolls straight through the streets of Tirano. We ate pizzoccheri in the square and felt we'd crossed a continent, not a border.",
        ),
        photo: "hero-lagobianco",
        destinationId: "st-moritz",
      },
    ],
    route: { originId: "zurich", stops: [{ destinationId: "lucerne", nights: 2 }, { destinationId: "chur", nights: 1 }, { destinationId: "st-moritz", nights: 2 }] },
    topics: ["stories", "rail", "nature"],
    createdAt: daysAgo(6),
  },
  {
    id: "s-night-trains-adriatic",
    authorId: "jonas",
    title: l("Nattåg till Adriatiska havet", "Night trains to the Adriatic"),
    dek: l("Från Hamburgs perronger till Splits strandpromenad – två nätter i liggvagn och en lång dag genom Alperna.", "From Hamburg's platforms to Split's waterfront – two nights in a couchette and one long day through the Alps."),
    cover: "split",
    minutes: 9,
    chapters: [
      {
        heading: l("Hamburg, kvart i åtta på kvällen", "Hamburg, a quarter to eight in the evening"),
        body: l(
          "Det finns ett särskilt ljud på en perrong när ett nattåg rullar in: ett slags trött suck, som om tåget också vet hur långt det ska. Jag hade en underslaf i en sexbäddskupé, delad med en pensionerad lärare från Lübeck, ett par från Rotterdam och en student som sov innan vi lämnat Harburg. Vi delade på chips och tågtrivia tills konduktören släckte. Sedan bara rälsens rytm genom Tyskland, och en dröm om kaffe.",
          "There's a particular sound on a platform when a night train pulls in: a sort of tired sigh, as if the train knows how far it's going too. I had a lower berth in a six-bed couchette, shared with a retired teacher from Lübeck, a couple from Rotterdam and a student asleep before we'd left Harburg. We shared crisps and railway trivia until the attendant dimmed the lights. Then just the rhythm of the rails through Germany, and a dream of coffee.",
        ),
        photo: "hamburg",
        destinationId: "hamburg",
      },
      {
        heading: l("Wien: frukost efter Linz", "Vienna: breakfast after Linz"),
        body: l(
          "Knackningen kom strax efter Linz: kaffe, en ostfralla och Donau utanför fönstret i morgondimma. Efter ungefär fjorton timmar steg jag av i Wien, mer utvilad än efter de flesta flyg. Två dagar i staden räckte för ett kaffehus om dagen, ett pass på Naschmarkt och en kväll på Heurigen i Grinzing. Wien är den perfekta mellanlandningen för den som reser på natten – en stad som är byggd för att sitta still i.",
          "The knock came just after Linz: coffee, a cheese roll and the Danube outside the window in morning mist. After about fourteen hours I stepped off in Vienna, better rested than after most flights. Two days in the city was enough for one coffee house a day, a session at the Naschmarkt and an evening at a Heuriger in Grinzing. Vienna is the perfect layover for anyone travelling by night – a city built for sitting still in.",
        ),
        photo: "vienna",
        destinationId: "vienna",
      },
      {
        heading: l("Zagreb: dagtåget söderut", "Zagreb: the day train south"),
        body: l(
          "Från Wien till Zagreb är det dagsljus som gäller: ungefär sju timmar via Graz och Maribor, med vinodlingar som tar över efter Semmering-trakterna. Zagreb överraskade mig. Övre staden är tyst och gaslyktorna tänds fortfarande för hand vid skymning. Jag åt štrukli, en sorts ostpasta, och satt på en uteservering på Tkalčićeva tills det var dags att gå tillbaka till stationen för nästa natt.",
          "From Vienna to Zagreb it's daylight all the way: about seven hours via Graz and Maribor, vineyards taking over from the Alpine foothills. Zagreb surprised me. The upper town is quiet and its gas lamps are still lit by hand at dusk. I ate štrukli, a kind of cheesy pastry, and sat on a terrace on Tkalčićeva until it was time to walk back to the station for the next night.",
        ),
        photo: "zagreb",
        destinationId: "zagreb",
      },
      {
        heading: l("Split: havet i fönstret", "Split: the sea in the window"),
        body: l(
          "Sommarnattåget till Split klättrar över Likaplatån medan du sover och vaknar ner mot kusten. Jag drog upp gardinen vid sextiden: karst, enbuskar och plötsligt en blå strimma. Tåget går långsamt, ofta försenat, och ingen bryr sig. I Split gick jag rakt från perrongen till Diocletianus palats, köpte en burek och satt på Rivan medan staden vaknade. Tre nätter senare ville jag inte åka hem. Kolla att nattåget går – det är säsongsbetonat.",
          "The summer night train to Split climbs over the Lika plateau while you sleep and wakes you on the way down to the coast. I pulled up the blind around six: karst, juniper and suddenly a blue stripe. The train is slow, often late, and nobody cares. In Split I walked straight from the platform to Diocletian's Palace, bought a burek and sat on the Riva as the city woke. Three nights later I didn't want to go home. Check the night train is running – it's seasonal.",
        ),
        photo: "split",
        destinationId: "split",
      },
    ],
    route: {
      originId: "hamburg",
      stops: [
        { destinationId: "vienna", nights: 2 },
        { destinationId: "zagreb", nights: 1 },
        { destinationId: "split", nights: 3 },
      ],
    },
    topics: ["stories", "rail", "experiences"],
    createdAt: daysAgo(3, 9),
  },
  {
    id: "s-lyon-bologna-food",
    authorId: "sofia",
    title: l("En matresa från Lyon till Bologna", "A food crawl from Lyon to Bologna"),
    dek: l("Fem städer, en maträtt i varje – och tåget som enda sällskap mellan måltiderna.", "Five cities, one dish in each – and the train for company between meals."),
    cover: "genoa",
    minutes: 10,
    chapters: [
      {
        heading: l("Lyon: bouchonens tyngd", "Lyon: the weight of a bouchon"),
        body: l(
          "Man går inte till en bouchon för att äta lätt. Rutiga dukar, en kanna Beaujolais och quenelle i kräftsås som serveras i en form som fortfarande bubblar. Jag beställde saucisson brioché och ångrade ingenting. Ägaren, som verkade ha arbetat där sedan sextiotalet, frågade varifrån jag kom. \"Bologna\", sa jag. Han nickade allvarligt, som om det förklarade både min aptit och mina åsikter om pasta. Det gjorde det.",
          "You don't go to a bouchon to eat lightly. Checked tablecloths, a jug of Beaujolais and quenelle in crayfish sauce served in a dish that's still bubbling. I ordered saucisson brioché and regretted nothing. The owner, who seemed to have worked there since the sixties, asked where I was from. \"Bologna,\" I said. He nodded gravely, as if that explained both my appetite and my opinions on pasta. It did.",
        ),
        photo: "lyon",
        destinationId: "lyon",
      },
      {
        heading: l("Turin: choklad och aperitivo", "Turin: chocolate and aperitivo"),
        body: l(
          "Vägen över Alperna via Modane har varit stängd långa perioder efter ett ras, så kolla läget innan – när den är öppen tar resan runt fyra timmar. I Turin började jag med bicerin, kaffe, choklad och grädde i lager i ett litet glas, på ett kafé som serverat det i två hundra år. På kvällen: aperitivo under arkaderna, där ett glas vermut kommer med så mycket småmat att middagen blir överflödig.",
          "The route over the Alps via Modane has been closed for long periods after a landslide, so check before you go – when it's open the trip takes around four hours. In Turin I started with bicerin, coffee, chocolate and cream layered in a small glass, at a café that has served it for two hundred years. In the evening: aperitivo under the arcades, where a glass of vermouth arrives with so many snacks that dinner becomes optional.",
        ),
        photo: "turin",
        destinationId: "turin",
      },
      {
        heading: l("Genua: focaccia till frukost", "Genoa: focaccia for breakfast"),
        body: l(
          "Genuesare doppar focaccia i cappuccinon på morgonen. Jag trodde att det var ett skämt tills jag såg en byggarbetare, en präst och en skolflicka göra det i samma bageri. Focaccian här är tunn, salt och glänsande av olivolja. Till lunch: trofie med pesto, mortelstött och nästan grönt som gräs. På eftermiddagen promenerade jag till Boccadasse och åt glass på stranden. Genua är rörig, högljudd och underskattad.",
          "The Genoese dunk focaccia into their morning cappuccino. I thought it was a joke until I saw a builder, a priest and a schoolgirl do it in the same bakery. The focaccia here is thin, salty and glistening with olive oil. For lunch: trofie with pesto, pounded in a mortar and green as grass. In the afternoon I walked to Boccadasse and ate gelato on the beach. Genoa is messy, loud and underrated.",
        ),
        photo: "genoa",
        destinationId: "genoa",
      },
      {
        heading: l("Parma: där osten bor", "Parma: where the cheese lives"),
        body: l(
          "I Parma doftar hela staden svagt av lagrad ost. Jag besökte ett mejeri utanför stan tidigt på morgonen, där mästaren knackade på hjulen med en liten hammare för att höra om de mognat rätt. Sedan culatello, den finaste av skinkorna, skuren tunn som papper, med ett glas mousserande Malvasia. Parma är liten nog att gå runt på en eftermiddag och god nog att stanna två nätter.",
          "In Parma the whole town smells faintly of aged cheese. I visited a dairy outside town early in the morning, where the master tapped the wheels with a little hammer to hear whether they'd aged properly. Then culatello, the finest of the hams, sliced paper-thin, with a glass of sparkling Malvasia. Parma is small enough to walk around in an afternoon and good enough to stay two nights.",
        ),
        photo: "parma",
        destinationId: "parma",
      },
      {
        heading: l("Bologna: hemma", "Bologna: home"),
        body: l(
          "Ungefär en timme med regionaltåg och jag var hemma. Jag avslutade resan där jag alltid avslutar: med tortellini in brodo, små som naveln på Venus enligt legenden, i en buljong som kokat sedan morgonen. Sedan Mercato delle Erbe med vänner och för mycket mortadella. Efter fem städer var slutsatsen enkel: den bästa maten finns där folk vägrar ha bråttom. Och det går ett tåg dit.",
          "About an hour on a regional train and I was home. I ended the trip where I always end: with tortellini in brodo, small as the navel of Venus according to legend, in a broth simmered since morning. Then the Mercato delle Erbe with friends and too much mortadella. After five cities the conclusion was simple: the best food is where people refuse to hurry. And there's a train that goes there.",
        ),
        photo: "bologna",
        destinationId: "bologna",
      },
    ],
    route: {
      originId: "lyon",
      stops: [
        { destinationId: "turin", nights: 2 },
        { destinationId: "genoa", nights: 1 },
        { destinationId: "parma", nights: 2 },
        { destinationId: "bologna", nights: 3 },
      ],
    },
    topics: ["stories", "food", "destinations"],
    createdAt: daysAgo(12, 10),
  },
  {
    id: "s-over-the-mountain-bergen",
    authorId: "freya",
    title: l("Över fjället till Bergen", "Over the mountain to Bergen"),
    dek: l("Bergensbanen, Flåmsbana och en fjord – Norges klassiska tåglinjer i lugn takt.", "The Bergen Line, the Flåm Railway and a fjord – Norway's classic lines at an easy pace."),
    cover: "flam",
    minutes: 8,
    chapters: [
      {
        heading: l("Oslo till Finse", "Oslo to Finse"),
        body: l(
          "Bergensbanen är resan jag rekommenderar till alla som säger att de inte gillar tåg. Den första timmen är skog och sjöar, trevligt men alldagligt. Sedan börjar stigningen, träden krymper och försvinner, och plötsligt är du ute på Hardangervidda. Finse, linjens högsta station på drygt 1 200 meter, har ingen bilväg alls. Stig av en natt om du kan. På kvällen är det bara vind, glaciären Hardangerjøkulen och ljudet av nästa tåg långt borta.",
          "The Bergen Line is the journey I recommend to anyone who says they don't like trains. The first hour is forest and lakes, pleasant but ordinary. Then the climb begins, the trees shrink and disappear, and suddenly you're out on the Hardangervidda plateau. Finse, the line's highest station at just over 1,200 metres, has no road at all. Get off for a night if you can. In the evening there's only wind, the Hardangerjøkulen glacier and the sound of the next train far away.",
        ),
        photo: "oslo",
        destinationId: "oslo",
      },
      {
        heading: l("Myrdal och Flåmsbana", "Myrdal and the Flåm Railway"),
        body: l(
          "I Myrdal byter du till Flåmsbana, en av världens brantaste normalspåriga banor. Den tar ungefär en timme ner till fjorden och sjunker nära 900 meter på vägen. Vid Kjosfossen stannar tåget så att alla kan kliva av och bli blöta av vattenfallet. Flåmsbana ingår inte helt i Interrail, så räkna med en extra biljett. Vill du hellre använda benen: hyr cykel och rulla ner på Rallarvegen.",
          "At Myrdal you change to the Flåm Railway, one of the steepest standard-gauge lines in the world. It takes about an hour down to the fjord and drops nearly 900 metres on the way. At Kjosfossen the train stops so everyone can step out and get soaked by the waterfall. The Flåm Railway isn't fully covered by Interrail, so budget for an extra ticket. If you'd rather use your legs: rent a bike and roll down the Rallarvegen.",
        ),
        photo: "flam",
        destinationId: "flam",
      },
      {
        heading: l("Flåm: fjorden på morgonen", "Flåm: the fjord in the morning"),
        body: l(
          "Flåm är fullt av folk mitt på dagen när kryssningsfartygen ligger inne. Men klockan sju på morgonen är Aurlandsfjorden spegelblank och tyst, och du delar kajen med en fiskare och några måsar. Ta en båt ut i Nærøyfjorden, världsarv och smal nog att du nästan kan röra bergväggarna. Eller gå upp mot Brekkefossen, en kort men brant stig ovanför byn med utsikt över hela dalen.",
          "Flåm is crowded at midday when the cruise ships are in. But at seven in the morning the Aurlandsfjord is mirror-calm and silent, and you share the quay with a fisherman and a few gulls. Take a boat out into the Nærøyfjord, a World Heritage site narrow enough that you can almost touch the cliffs. Or walk up to Brekkefossen, a short but steep path above the village with a view of the whole valley.",
        ),
        photo: "flam",
        destinationId: "flam",
      },
      {
        heading: l("Bergen i regnet", "Bergen in the rain"),
        body: l(
          "Bergen har regn ungefär två dagar av tre, och lokalborna säger att det inte finns dåligt väder, bara dåliga kläder. Jag håller med. Ta Fløibanen upp på fjället, gå ner genom skogen, och värm dig sedan med fiskesuppe i saluhallen vid Fisketorget. Bryggen är vacker men full; gå in i de smala gränderna bakom husen. Tre nätter är lagom – en för solen, om den kommer, och två för allt annat.",
          "Bergen gets rain roughly two days out of three, and locals say there's no bad weather, only bad clothing. I agree. Take the Fløibanen up the mountain, walk down through the forest, then warm up with fish soup in the market hall at the fish market. Bryggen is beautiful but busy; slip into the narrow lanes behind the façades. Three nights is about right – one for the sun, if it shows up, and two for everything else.",
        ),
        photo: "bergen",
        destinationId: "bergen",
      },
    ],
    route: {
      originId: "oslo",
      stops: [
        { destinationId: "flam", nights: 2 },
        { destinationId: "bergen", nights: 3 },
      ],
    },
    topics: ["stories", "rail", "nature"],
    createdAt: daysAgo(18, 8),
  },
  {
    id: "s-slow-portugal",
    authorId: "ines",
    title: l("Långsamma Portugal", "Slow Portugal"),
    dek: l("Från Porto till Algarve, två städer i veckan, med bok och termos.", "From Porto to the Algarve, two towns a week, with a book and a flask."),
    cover: "coimbra",
    minutes: 9,
    chapters: [
      {
        heading: l("Porto: att lämna hemma", "Porto: leaving home"),
        body: l(
          "Jag har bott i Porto hela livet och ändå börjar varje resa i stationshallen på São Bento, där tjugotusen kakelplattor berättar Portugals historia i blått och vitt. Jag tittar alltid upp innan jag går till perrongen. Den här gången hade jag tre veckor, en roman jag aldrig hunnit läsa och ett enda löfte till mig själv: aldrig mer än två timmar på tåget per dag.",
          "I've lived in Porto all my life, yet every journey still begins in the hall at São Bento, where twenty thousand tiles tell Portugal's story in blue and white. I always look up before heading to the platform. This time I had three weeks, a novel I'd never found time to read and a single promise to myself: never more than two hours on the train in a day.",
        ),
        photo: "porto",
        destinationId: "porto",
      },
      {
        heading: l("Coimbra: biblioteket med fladdermöss", "Coimbra: the library with bats"),
        body: l(
          "Coimbra är en universitetsstad på en kulle, och universitetets barockbibliotek har en hemlighet: små fladdermöss som jagar insekter bland böckerna om natten. Bibliotekarierna täcker borden varje kväll. Jag gick där med munnen öppen. På kvällen fado – här sjungs den av studenter i svarta kappor, och man applåderar inte, man harklar sig. Tre nätter blev för lite, som alltid i Coimbra.",
          "Coimbra is a university town on a hill, and its baroque library has a secret: tiny bats that hunt insects among the books at night. The librarians cover the tables every evening. I walked through with my mouth open. In the evening, fado – sung here by students in black capes, and you don't clap, you clear your throat. Three nights was too few, as always in Coimbra.",
        ),
        photo: "coimbra",
        destinationId: "coimbra",
      },
      {
        heading: l("Lissabon: utsikter och färjan", "Lisbon: viewpoints and the ferry"),
        body: l(
          "Lissabon tröttar ut den som har bråttom, så jag hade inte bråttom. En utsiktspunkt om dagen, aldrig fler. Senhora do Monte vid solnedgången, med en flaska vinho verde. Färjan över Tejo till Cacilhas bara för att se staden från vattnet. Och en eftermiddag på en bänk i Estrela-parken med boken, medan spårvagnarna gnisslade förbi. Från Lissabon tar tåget dig till Évora på ungefär en och en halv timme.",
          "Lisbon wears out anyone in a hurry, so I wasn't in one. One viewpoint a day, never more. Senhora do Monte at sunset, with a bottle of vinho verde. The ferry across the Tagus to Cacilhas just to see the city from the water. And an afternoon on a bench in the Estrela garden with my book, while the trams squealed past. From Lisbon the train reaches Évora in about an hour and a half.",
        ),
        photo: "lisbon",
        destinationId: "lisbon",
      },
      {
        heading: l("Évora: värmen och tystnaden", "Évora: heat and silence"),
        body: l(
          "Alentejo är Portugals tystaste landskap: korkekar, vete och vita byar. Évora har ett romerskt tempel mitt i stan och ett kapell klätt med ben, med en inskription som påminner besökaren om att vi alla hamnar där till slut. Mitt på dagen stängs fönsterluckorna och staden sover. Jag gjorde likadant. På kvällen åt jag fläsk med musslor, och lärde mig att Alentejo inte har bråttom med något.",
          "The Alentejo is Portugal's quietest landscape: cork oaks, wheat and whitewashed villages. Évora has a Roman temple in the middle of town and a chapel lined with bones, with an inscription reminding visitors that we all end up there eventually. At midday the shutters close and the town sleeps. I did the same. In the evening I ate pork with clams and learned that the Alentejo is in no hurry about anything.",
        ),
        photo: "evora",
        destinationId: "evora",
      },
      {
        heading: l("Lagos: havet till slut", "Lagos: the sea at last"),
        body: l(
          "Till Algarve tar man den långsamma vägen, med byte och ett regionaltåg längs kusten som stannar i varje by. Det tog nästan hela dagen och jag läste ut romanen. I Lagos gick jag direkt ut till Ponta da Piedade och satt på klippkanten medan solen sjönk över Atlanten. Tre veckor, sex städer, inga flyg. Portugal är inte stort, men det är djupt.",
          "To the Algarve you take the slow way, with a change and a regional train along the coast that stops at every village. It took most of the day and I finished the novel. In Lagos I walked straight out to Ponta da Piedade and sat on the cliff edge as the sun sank into the Atlantic. Three weeks, six towns, no flights. Portugal isn't big, but it's deep.",
        ),
        photo: "lagos",
        destinationId: "lagos",
      },
    ],
    route: {
      originId: "porto",
      stops: [
        { destinationId: "coimbra", nights: 3 },
        { destinationId: "lisbon", nights: 4 },
        { destinationId: "evora", nights: 2 },
        { destinationId: "lagos", nights: 3 },
      ],
    },
    topics: ["stories", "destinations", "food"],
    createdAt: daysAgo(22, 11),
  },
  {
    id: "s-small-towns-central-europe",
    authorId: "tomas",
    title: l("Centraleuropas små städer", "Central Europe's small towns"),
    dek: l("Benkapell, kanoter och kloster – en vecka mellan Prag och Wien utan att stanna i någon av dem.", "Bone chapels, canoes and abbeys – a week between Prague and Vienna without stopping in either."),
    cover: "cesky-krumlov",
    minutes: 8,
    chapters: [
      {
        heading: l("Kutná Hora: silverstaden", "Kutná Hora: the silver town"),
        body: l(
          "För sjuhundra år sedan var Kutná Hora nästan lika rik som Prag, tack vare silvergruvorna. Idag är det en sömnig småstad med en katedral som verkar alldeles för stor för den. De flesta kommer för benkapellet i Sedlec och åker hem igen. Stanna en natt. På kvällen, när dagsbesökarna gått, har du gränderna kring Sankta Barbara för dig själv, och ölen på torget kostar hälften av vad den gör i Prag.",
          "Seven hundred years ago Kutná Hora was nearly as rich as Prague, thanks to its silver mines. Today it's a sleepy small town with a cathedral that seems far too big for it. Most people come for the Sedlec bone chapel and go home again. Stay the night. In the evening, when the day-trippers have gone, you have the lanes around St Barbara's to yourself, and a beer on the square costs half what it does in Prague.",
        ),
        photo: "kutna-hora",
        destinationId: "kutna-hora",
      },
      {
        heading: l("Český Krumlov: floden och slottet", "Český Krumlov: the river and the castle"),
        body: l(
          "Český Krumlov är vacker nästan till överdrift: ett slott, en slingrande flod, röda tak. På sommaren är den full, men det finns ett knep – ta dig ut på floden. Vi hyrde en kanot och paddlade ut genom staden och in i skogen, förbi flodkrogar och små dammluckor där alla skriker lite. På kvällen, tillbaka i stan, spelade någon fiol under slottsbron. Det lät som en film, men det var bara tisdag.",
          "Český Krumlov is beautiful almost to excess: a castle, a winding river, red roofs. In summer it's packed, but there's a trick – get on the river. We rented a canoe and paddled out through town into the forest, past riverside inns and small weirs where everyone screams a little. That evening, back in town, someone played the violin under the castle bridge. It sounded like a film, but it was just Tuesday.",
        ),
        photo: "cesky-krumlov",
        destinationId: "cesky-krumlov",
      },
      {
        heading: l("Melk: klostret och Donau", "Melk: the abbey and the Danube"),
        body: l(
          "Från Český Krumlov tog vi oss söderut över gränsen till Linz och vidare längs Donau till Melk – några byten, men lätta. Benediktinerklostret i Melk är så guldigt att det nästan bländar, och biblioteket luktar gammalt papper på bästa sätt. Nästa morgon hyrde vi cyklar och rullade nedför Wachaudalen till Krems, förbi aprikosodlingar och vinbyar. Från Krems tar tåget en till Wien på ungefär en timme.",
          "From Český Krumlov we headed south over the border to Linz and on along the Danube to Melk – a few changes, but easy ones. Melk's Benedictine abbey is so golden it almost dazzles, and the library smells of old paper in the best way. Next morning we hired bikes and rolled down the Wachau valley to Krems, past apricot orchards and wine villages. From Krems the train takes you to Vienna in about an hour.",
        ),
        photo: "melk",
        destinationId: "melk",
      },
      {
        heading: l("Wien: en storstad till slut", "Vienna: a big city at last"),
        body: l(
          "Efter en vecka i småstäder kändes Wien enorm. Vi gjorde det enkla: kaffe på ett gammalt kaffehus, en korv vid ett stånd sent på kvällen och en promenad längs Ringstrasse. Men jag märkte att jag saknade de små städerna redan. Det är där Centraleuropa lever – mellan de stora städerna, i de ställen som har en station men sällan en guidebok.",
          "After a week of small towns, Vienna felt enormous. We did the simple things: coffee at an old coffee house, a sausage from a stand late at night and a walk along the Ringstrasse. But I noticed I already missed the small towns. That's where Central Europe lives – between the big cities, in the places that have a station but rarely a guidebook.",
        ),
        photo: "vienna",
        destinationId: "vienna",
      },
    ],
    route: {
      originId: "prague",
      stops: [
        { destinationId: "kutna-hora", nights: 1 },
        { destinationId: "cesky-krumlov", nights: 2 },
        { destinationId: "melk", nights: 2 },
        { destinationId: "vienna", nights: 2 },
      ],
    },
    topics: ["stories", "destinations", "experiences"],
    createdAt: daysAgo(27, 9),
  },
  {
    id: "s-riviera-regional",
    authorId: "amelie",
    title: l("Rivieran på regionaltåg", "The Riviera on regional trains"),
    dek: l("En skissbok från Nice till Cinque Terre – inga reservationer, bara havet till höger.", "A sketchbook from Nice to the Cinque Terre – no reservations, just the sea on the right."),
    cover: "menton",
    minutes: 8,
    chapters: [
      {
        heading: l("Nice: marknaden och socca", "Nice: the market and socca"),
        body: l(
          "Jag börjar alltid i Nice på Cours Saleya, där blomstermarknaden luktar mimosa i februari och persika i juli. Socca, en tunn pannkaka av kikärtsmjöl, äts het direkt ur pannan med mycket svartpeppar. Jag ritade en gammal kvinna som sålt citroner på samma plats i fyrtio år. Hon ville se teckningen och sa att jag gjort henne för ung. Sedan gav hon mig en citron.",
          "I always start in Nice at the Cours Saleya, where the flower market smells of mimosa in February and peaches in July. Socca, a thin chickpea pancake, is eaten hot straight from the pan with lots of black pepper. I sketched an old woman who has sold lemons in the same spot for forty years. She wanted to see the drawing and said I'd made her too young. Then she gave me a lemon.",
        ),
        photo: "nice",
        destinationId: "nice",
      },
      {
        heading: l("Menton: Frankrikes sista stad", "Menton: France's last town"),
        body: l(
          "Regionaltåget från Nice till Menton tar runt en halvtimme och stannar i varje vik – Villefranche, Beaulieu, Cap-d'Ail. Stig av var du vill. Menton är lugnare, varmare och gulare än resten av kusten. Jag fyllde fyra sidor med trapporna upp till Saint-Michel och glömde äta lunch. På kvällen gick jag längs stranden ända fram till den italienska gränsen och såg lamporna tändas i Ventimiglia.",
          "The regional train from Nice to Menton takes around half an hour and stops at every cove – Villefranche, Beaulieu, Cap-d'Ail. Get off wherever you like. Menton is calmer, warmer and yellower than the rest of the coast. I filled four pages with the stairways up to Saint-Michel and forgot to eat lunch. In the evening I walked along the shore right to the Italian border and watched the lights come on in Ventimiglia.",
        ),
        photo: "menton",
        destinationId: "menton",
      },
      {
        heading: l("Genua: över gränsen", "Genoa: across the border"),
        body: l(
          "I Ventimiglia byter du till italienska tåg, och plötsligt ändras allt: ljudet av utropen, kaffet på stationen, färgen på husen. Kustbanan till Genua går genom tunnel efter tunnel, med glimtar av hav mellan. Genua är en hamnstad som inte bryr sig om att imponera. Jag gick vilse i caruggi, de smala gränderna i gamla stan, och ritade tvätt som hängde mellan husen fem våningar upp.",
          "At Ventimiglia you change to Italian trains, and suddenly everything shifts: the sound of the announcements, the coffee at the station, the colour of the houses. The coastal line to Genoa runs through tunnel after tunnel, with glimpses of sea in between. Genoa is a port city that doesn't care about impressing anyone. I got lost in the caruggi, the narrow lanes of the old town, and sketched washing strung between houses five floors up.",
        ),
        photo: "genoa",
        destinationId: "genoa",
      },
      {
        heading: l("Cinque Terre: de höga stigarna", "Cinque Terre: the high paths"),
        body: l(
          "Alla vet hur Cinque Terre ser ut från vattnet. Färre har sett det ovanifrån. Jag tog stigen från Manarola upp genom vinterrasserna till Volastra, där bönderna fortfarande bär druvorna på ryggen i september. Byarna nedanför såg ut som färgfläckar på en palett. Det lokala tåget mellan byarna tar bara några minuter, så det är lätt att gå ett stycke och åka tillbaka. Min skissbok tog slut på den sista sidan.",
          "Everyone knows what the Cinque Terre looks like from the water. Fewer have seen it from above. I took the path from Manarola up through the vineyard terraces to Volastra, where growers still carry the grapes on their backs in September. The villages below looked like dabs of colour on a palette. The local train between villages takes only a few minutes, so it's easy to walk a stretch and ride back. My sketchbook ran out on the last page.",
        ),
        photo: "cinqueterre",
        destinationId: "cinqueterre",
      },
    ],
    route: {
      originId: "nice",
      stops: [
        { destinationId: "menton", nights: 2 },
        { destinationId: "genoa", nights: 2 },
        { destinationId: "cinqueterre", nights: 3 },
      ],
    },
    topics: ["stories", "rail", "destinations"],
    createdAt: daysAgo(15, 10),
  },
  {
    id: "s-christmas-markets",
    authorId: "maja",
    title: l("Julmarknader med tåg", "Christmas markets by rail"),
    dek: l("Från Lübecks marsipan till Wiens punsch – en adventsresa söderut i mörker och glögg.", "From Lübeck's marzipan to Vienna's punch – an Advent journey south through darkness and mulled wine."),
    cover: "nuremberg",
    minutes: 7,
    chapters: [
      {
        heading: l("Lübeck: marsipan och tegel", "Lübeck: marzipan and brick"),
        body: l(
          "Från Göteborg tog jag tåget söderut via Köpenhamn och Hamburg, och kom till Lübeck när det redan var mörkt vid fyra. Den gamla hansastaden ligger på en ö, och julmarknaden sprider sig mellan tegelkyrkorna. Jag fotograferade glittret i regnet och köpte marsipan, som staden är känd för. Lübeck är perfekt första stopp: nära hemifrån men tydligt någon annanstans.",
          "From Gothenburg I took the train south via Copenhagen and Hamburg, arriving in Lübeck when it was already dark at four. The old Hanseatic town sits on an island, and the Christmas market spreads between the brick churches. I photographed the glitter in the rain and bought marzipan, which the town is famous for. Lübeck is a perfect first stop: close to home but clearly somewhere else.",
        ),
        photo: "lubeck",
        destinationId: "lubeck",
      },
      {
        heading: l("Nürnberg: den stora", "Nuremberg: the big one"),
        body: l(
          "Nürnbergs Christkindlesmarkt är en av Tysklands mest kända, och ja, den är full. Men gå dit en vardagsmorgon och den är förvånansvärt lugn. Små korvar, tre i ett bröd, pepparkakor och glögg i muggar formade som stövlar. Jag tillbringade en hel eftermiddag med att fotografera ångan från glöggkastrullerna i motljus. Borgen ovanför staden har den bästa utsikten över marknadens tak.",
          "Nuremberg's Christkindlesmarkt is one of Germany's most famous, and yes, it's crowded. But go on a weekday morning and it's surprisingly calm. Little sausages, three in a roll, gingerbread and mulled wine in boot-shaped mugs. I spent a whole afternoon photographing the steam from the wine pots against the light. The castle above town has the best view over the market's roofs.",
        ),
        photo: "nuremberg",
        destinationId: "nuremberg",
      },
      {
        heading: l("Salzburg: snö och sång", "Salzburg: snow and song"),
        body: l(
          "Det började snöa någonstans efter München. Salzburg i december är nästan för vacker – marknaden vid domen, fästningen upplyst ovanför, och någon som alltid spelar dragspel. Jag tog lokaltåget en eftermiddag till Oberndorf, där \"Stilla natt\" först sjöngs, och stod i ett litet kapell med tjugo främlingar som alla nynnade. Det var den finaste stunden på hela resan.",
          "It started snowing somewhere after Munich. Salzburg in December is almost too beautiful – the market by the cathedral, the fortress lit up above, and always someone playing an accordion. One afternoon I took the local train to Oberndorf, where \"Silent Night\" was first sung, and stood in a small chapel with twenty strangers all humming. It was the finest moment of the whole trip.",
        ),
        photo: "salzburg",
        destinationId: "salzburg",
      },
      {
        heading: l("Wien: punsch och ljus", "Vienna: punch and lights"),
        body: l(
          "Wien har inte en julmarknad, utan ett dussin. Rathausplatz är den stora, men jag föredrog de små i Spittelberg, där gränderna är smala och borden handgjorda. Här dricker man punsch snarare än glögg, gärna med apelsin. Jag tog hem en hel bildserie av människor som värmde händerna runt muggar. Nattåget norrut tog mig hem till ett mörkt Sverige, men jag hade ljuset med mig.",
          "Vienna doesn't have one Christmas market but a dozen. Rathausplatz is the big one, but I preferred the small ones in Spittelberg, where the lanes are narrow and the stalls are handmade. Here you drink punch rather than mulled wine, often with orange. I came home with a whole series of photos of people warming their hands around mugs. The night train north took me home to a dark Sweden, but I brought the light with me.",
        ),
        photo: "vienna",
        destinationId: "vienna",
      },
    ],
    route: {
      originId: "gothenburg",
      stops: [
        { destinationId: "lubeck", nights: 1 },
        { destinationId: "nuremberg", nights: 2 },
        { destinationId: "salzburg", nights: 2 },
        { destinationId: "vienna", nights: 3 },
      ],
    },
    topics: ["stories", "experiences", "food"],
    createdAt: daysAgo(1, 18),
  },
  {
    id: "s-first-interrail-19",
    authorId: "luca",
    title: l("Första Interrail, 19 år", "First Interrail at 19"),
    dek: l("Allt jag gjorde fel, och varför jag skulle göra det igen imorgon.", "Everything I got wrong, and why I'd do it again tomorrow."),
    cover: "prague",
    minutes: 8,
    chapters: [
      {
        heading: l("Venedig: misstag nummer ett", "Venice: mistake number one"),
        body: l(
          "Jag packade som för en månad i ett hotell: tre par skor, en hårtork och en ryggsäck på arton kilo. Vid Venezia Santa Lucia insåg jag att Venedig består av broar, och broar av trappor. Efter den första dagen lämnade jag två par skor på vandrarhemmet. Men på kvällen, när jag satt vid en kanal i Cannaregio med ett glas vin för två euro, förstod jag varför folk reser.",
          "I packed as if for a month in a hotel: three pairs of shoes, a hairdryer and an eighteen-kilo backpack. At Venezia Santa Lucia I realised Venice is made of bridges, and bridges are made of steps. After the first day I left two pairs of shoes at the hostel. But that evening, sitting by a canal in Cannaregio with a two-euro glass of wine, I understood why people travel.",
        ),
        photo: "venice",
        destinationId: "venice",
      },
      {
        heading: l("Wien: reservationer", "Vienna: reservations"),
        body: l(
          "Ingen sa till mig att snabbtåg i Italien kräver reservation. Konduktören var vänlig men bestämd, och jag betalade en avgift som kostade mig två middagar. Lärdom: kolla innan. Resten av vägen till Wien gick genom Alperna och jag satt med näsan mot rutan i sju timmar. I Wien bodde jag på ett vandrarhem med folk från tolv länder och åt schnitzel stor som en tallrik.",
          "Nobody told me fast trains in Italy need reservations. The conductor was kind but firm, and I paid a fee that cost me two dinners. Lesson: check before. The rest of the way to Vienna wound through the Alps and I sat with my nose against the window for seven hours. In Vienna I stayed in a hostel with people from twelve countries and ate a schnitzel the size of a plate.",
        ),
        photo: "vienna",
        destinationId: "vienna",
      },
      {
        heading: l("Budapest: badet och vännerna", "Budapest: the baths and the friends"),
        body: l(
          "Budapest var där resan förändrades. Jag mötte tre personer på tåget från Wien – en från Portugal, två från Danmark – och vi reste ihop resten av sommaren. Vi tillbringade en hel dag i ett av de stora termalbaden, spelade schack med pensionärerna i vattnet och förlorade varje parti. På kvällen gick vi över Kedjebron och såg parlamentet lysa i Donau.",
          "Budapest was where the trip changed. I met three people on the train from Vienna – one from Portugal, two from Denmark – and we travelled together for the rest of the summer. We spent a whole day in one of the big thermal baths, playing chess with pensioners in the water and losing every game. In the evening we walked across the Chain Bridge and watched the parliament glow in the Danube.",
        ),
        photo: "budapest",
        destinationId: "budapest",
      },
      {
        heading: l("Prag och München: att komma hem", "Prague and Munich: coming home"),
        body: l(
          "Prag var vackert och fullt, och vi hittade de bästa ställena genom att gå åt motsatt håll från alla andra. Sedan München, där vi delade på oss under en kastanj i en ölträdgård. Jag åkte hem med en ryggsäck på tio kilo och en gruppchatt som fortfarande är aktiv. Mitt råd till den som ska åka för första gången: packa hälften, stanna längre, och prata med den som sitter bredvid dig.",
          "Prague was beautiful and crowded, and we found the best places by walking in the opposite direction to everyone else. Then Munich, where we said goodbye under a chestnut tree in a beer garden. I went home with a ten-kilo backpack and a group chat that's still active. My advice to anyone going for the first time: pack half, stay longer, and talk to whoever sits next to you.",
        ),
        photo: "prague",
        destinationId: "prague",
      },
    ],
    route: {
      originId: "milan",
      stops: [
        { destinationId: "venice", nights: 2 },
        { destinationId: "vienna", nights: 2 },
        { destinationId: "budapest", nights: 3 },
        { destinationId: "prague", nights: 3 },
        { destinationId: "munich", nights: 2 },
      ],
    },
    topics: ["stories", "rail", "experiences", "foryou"],
    createdAt: daysAgo(9, 20),
  },
];

export const storyById: Record<string, Story> = Object.fromEntries(stories.map((s) => [s.id, s]));
