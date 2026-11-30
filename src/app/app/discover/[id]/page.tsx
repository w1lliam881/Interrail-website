import { notFound } from "next/navigation";
import { destinationById, destinations } from "@/features/destinations/data";
import details from "@/features/destinations/details.json";
import { detailsSchema } from "@/features/destinations/details";
import { DestinationPage } from "@/components/discover/destination-page";

export function generateStaticParams() {
  return destinations.map((d) => ({ id: d.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!destinationById[id]) notFound();
  const parsed = detailsSchema.safeParse((details as Record<string, unknown>)[id]);
  return <DestinationPage id={id} details={parsed.success ? parsed.data : null} />;
}
