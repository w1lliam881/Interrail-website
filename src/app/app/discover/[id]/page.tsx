import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { photos } from "@/features/destinations/photos";
import { JsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/site";
import { destinationById, destinations } from "@/features/destinations/data";
import details from "@/features/destinations/details.json";
import { detailsSchema } from "@/features/destinations/details";
import { DestinationPage } from "@/components/discover/destination-page";

export function generateStaticParams() {
  return destinations.map((d) => ({ id: d.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const d = destinationById[id];
  if (!d) return {};
  const title = `${d.name.sv} med tåg – ${d.country.sv}`;
  const description = [d.line?.sv, `Tågförbindelser, sevärdheter, närliggande platser och idéer för en Interrail-resa till ${d.name.sv}.`].filter(Boolean).join(" ");
  const img = photos[id];
  return {
    title, description,
    alternates: { canonical: `/app/discover/${id}` },
    openGraph: { title, description, url: `/app/discover/${id}`, type: "article", images: img ? [{ url: img.src, width: img.width, height: img.height }] : undefined },
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!destinationById[id]) notFound();
  const parsed = detailsSchema.safeParse((details as Record<string, unknown>)[id]);
  const d = destinationById[id];
  const img = photos[id];
  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "TouristDestination", name: d.name.sv, description: d.line?.sv,
        url: `${SITE_URL}/app/discover/${id}`, image: img ? `${SITE_URL}${img.src}` : undefined,
        geo: { "@type": "GeoCoordinates", latitude: d.lat, longitude: d.lon },
        containedInPlace: { "@type": "Country", name: d.country.sv },
      }} />
      <DestinationPage id={id} details={parsed.success ? parsed.data : null} />
    </>
  );
}
