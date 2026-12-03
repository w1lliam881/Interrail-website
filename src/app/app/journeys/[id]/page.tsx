import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { destinationById } from "@/features/destinations/data";
import { photos } from "@/features/destinations/photos";
import { JsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/site";
import { journeyById, journeys } from "@/features/journeys/journeys";
import { JourneyDetail } from "@/components/journeys/journey-detail";

export function generateStaticParams() {
  return journeys.map((j) => ({ id: j.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const j = journeyById[id];
  if (!j) return {};
  const nights = j.stops.reduce((a, s) => a + s.nights, 0);
  const title = `${j.title.sv} – Interrail-rutt, ${nights} nätter`;
  const description = `${j.intro.sv} ${j.stops.map((s) => destinationById[s.id]?.name.sv).join(" → ")}.`;
  const img = photos[j.cover];
  return {
    title, description,
    alternates: { canonical: `/app/journeys/${id}` },
    openGraph: { title, description, url: `/app/journeys/${id}`, type: "article", images: img ? [{ url: img.src, width: img.width, height: img.height }] : undefined },
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!journeyById[id]) notFound();
  const j = journeyById[id];
  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "TouristTrip", name: j.title.sv, description: j.intro.sv, url: `${SITE_URL}/app/journeys/${id}`,
        itinerary: { "@type": "ItemList", itemListElement: j.stops.map((s, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "TouristDestination", name: destinationById[s.id]?.name.sv, url: `${SITE_URL}/app/discover/${s.id}` } })) },
      }} />
      <JourneyDetail id={id} />
    </>
  );
}
