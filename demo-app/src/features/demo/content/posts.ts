import type { Post } from "../types";
import { daysAgo } from "../time";

/** Community posts by the fictional demo users. */
export const posts: Post[] = [
  {
    id: "p-bernina-morning",
    authorId: "leo",
    kind: "clip",
    photos: ["hero-lagobianco", "st-moritz", "chur"],
    caption: {
      sv: "06.48 från St. Moritz. Regionaltåget, öppet fönster, Lago Bianco i blått. Bästa 40 minuterna på hela resan.",
      en: "06:48 from St. Moritz. The regional train, window down, Lago Bianco in blue. Best 40 minutes of the whole trip.",
    },
    destinationId: "st-moritz",
    gemId: "bernina-window",
    topics: ["rail", "gems", "nature", "foryou"],
    createdAt: daysAgo(2),
    likes: 1284,
    comments: [
      { id: "c1", authorId: "noah", text: "Höger sida hela vägen till Alp Grüm! / Right side all the way to Alp Grüm!", createdAt: daysAgo(2) },
    ],
  },
];

export const postById: Record<string, Post> = Object.fromEntries(posts.map((p) => [p.id, p]));
