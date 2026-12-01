import type { Story } from "../types";
import { daysAgo } from "../time";

/** Editorial travel stories by the fictional demo users. Each follows a route that can become a trip. */
export const stories: Story[] = [
  {
    id: "s-alps-slowly",
    authorId: "noah",
    title: { sv: "Alperna, långsamt", en: "The Alps, slowly" },
    dek: { sv: "Fem dagar från Zürich till Tirano med regionaltåg, vandringskängor och inga reservationer.", en: "Five days from Zurich to Tirano by regional train, hiking boots and no reservations." },
    cover: "hero-landwasser",
    minutes: 6,
    chapters: [
      {
        heading: { sv: "Lucerne: sjön först", en: "Lucerne: the lake first" },
        body: { sv: "Vi började med båten i stället för tåget. Det är det långsammaste sättet att lämna Luzern och det enda rätta.", en: "We started with the boat instead of the train. It is the slowest way to leave Lucerne and the only right one." },
        photo: "lucerne",
        destinationId: "lucerne",
      },
      {
        heading: { sv: "Chur: grinden till Graubünden", en: "Chur: the gate to Graubünden" },
        body: { sv: "Albulabanan börjar här. Sätt dig till vänster och vänta på Landwasserviadukten efter Filisur.", en: "The Albula line starts here. Sit on the left and wait for the Landwasser Viaduct after Filisur." },
        photo: "chur",
        destinationId: "chur",
      },
      {
        heading: { sv: "St. Moritz till Tirano", en: "St. Moritz to Tirano" },
        body: { sv: "Från glaciärer till palmer på två och en halv timme. Berninabanan är ett geografiprov i fönsterformat.", en: "From glaciers to palm trees in two and a half hours. The Bernina line is a geography exam in window format." },
        photo: "hero-lagobianco",
        destinationId: "st-moritz",
      },
    ],
    route: { originId: "zurich", stops: [{ destinationId: "lucerne", nights: 2 }, { destinationId: "chur", nights: 1 }, { destinationId: "st-moritz", nights: 2 }] },
    topics: ["stories", "rail", "nature"],
    createdAt: daysAgo(6),
  },
];

export const storyById: Record<string, Story> = Object.fromEntries(stories.map((s) => [s.id, s]));
