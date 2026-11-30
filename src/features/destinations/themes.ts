/** Editorial travel themes for Discover. Each theme is a ready-made idea that can become a trip. */
export type Theme = {
  id: string;
  cover: string; // photo id
  title: { sv: string; en: string };
  intro: { sv: string; en: string };
  destinations: string[];
};

export const themes: Theme[] = [
  {
    id: "alps",
    cover: "hero-lagobianco",
    title: { sv: "Alperna med tåg", en: "The Alps by train" },
    intro: {
      sv: "Sjöar, viadukter och byar där tåget är det naturliga sättet att resa. Långsamt, grönt och oförglömligt.",
      en: "Lakes, viaducts and villages where the train is the natural way to travel. Slow, green and unforgettable.",
    },
    destinations: ["lucerne", "lauterbrunnen", "munich", "salzburg", "hallstatt"],
  },
  {
    id: "capitals",
    cover: "prague",
    title: { sv: "Klassiska huvudstäder", en: "Classic capitals" },
    intro: {
      sv: "Fyra städer, korta tågresor emellan och mer historia än du hinner se. Den perfekta första Interrail-resan.",
      en: "Four cities, short train rides between them and more history than you'll have time for. The perfect first Interrail trip.",
    },
    destinations: ["berlin", "prague", "vienna", "budapest"],
  },
  {
    id: "mediterranean",
    cover: "cinqueterre",
    title: { sv: "Medelhavets kust", en: "The Mediterranean coast" },
    intro: {
      sv: "Från Rivierans ljus till Neapels pizzerior – med havet utanför fönstret större delen av vägen.",
      en: "From the light of the Riviera to the pizzerias of Naples – with the sea outside the window most of the way.",
    },
    destinations: ["nice", "cinqueterre", "florence", "rome", "naples"],
  },
  {
    id: "adriatic",
    cover: "split",
    title: { sv: "Mot Adriatiska havet", en: "Towards the Adriatic" },
    intro: {
      sv: "Kanaler i Venedig, gröna Ljubljana och till sist Split vid havet. Långsammare tåg, men värt varje timme.",
      en: "Venetian canals, green Ljubljana and finally Split by the sea. Slower trains, but worth every hour.",
    },
    destinations: ["venice", "ljubljana", "zagreb", "split"],
  },
  {
    id: "north",
    cover: "bruges",
    title: { sv: "Norra Europa", en: "Northern Europe" },
    intro: {
      sv: "Snabba tåg från Köpenhamn ner mot Paris, via hamnstäder, kanaler och medeltida torg.",
      en: "Fast trains from Copenhagen down to Paris, via port cities, canals and medieval squares.",
    },
    destinations: ["copenhagen", "hamburg", "amsterdam", "bruges", "paris"],
  },
  {
    id: "iberia",
    cover: "porto",
    title: { sv: "Iberiska halvön", en: "The Iberian Peninsula" },
    intro: {
      sv: "Barcelona, Sevilla, Lissabon och Porto. Observera: mellan Spanien och Portugal är tågförbindelserna begränsade.",
      en: "Barcelona, Seville, Lisbon and Porto. Note: rail links between Spain and Portugal are limited.",
    },
    destinations: ["barcelona", "seville", "lisbon", "porto"],
  },
];
