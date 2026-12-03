import type { MetadataRoute } from "next";
import { destinations } from "@/features/destinations/data";
import { journeys } from "@/features/journeys/journeys";
import { SITE_URL } from "@/lib/site";

/** Public, useful pages only – personal planning pages are excluded (see robots.ts). */
export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({ url: `${SITE_URL}${path}`, changeFrequency: "monthly", priority });
  return [
    page("/", 1),
    page("/app/trips/new", 0.9),
    page("/app/discover", 0.9),
    page("/app/journeys", 0.9),
    page("/guide", 0.8),
    page("/app/map", 0.6),
    ...journeys.map((j) => page(`/app/journeys/${j.id}`, 0.7)),
    ...destinations.map((d) => page(`/app/discover/${d.id}`, 0.6)),
  ];
}
