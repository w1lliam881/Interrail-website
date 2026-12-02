import { journeys } from "@/features/journeys/journeys";

/** Editorial travel themes for Discover and the homepage – the curated example journeys, in a lighter shape. */
export type Theme = {
  id: string;
  cover: string; // photo id
  title: { sv: string; en: string };
  intro: { sv: string; en: string };
  destinations: string[];
};

export const themes: Theme[] = journeys.map((j) => ({ id: j.id, cover: j.cover, title: j.title, intro: j.intro, destinations: j.stops.map((s) => s.id) }));
