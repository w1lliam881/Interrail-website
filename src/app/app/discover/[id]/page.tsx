import { notFound } from "next/navigation";
import { destinationById, destinations } from "@/features/destinations/data";
import { DestinationPage } from "@/components/discover/destination-page";

export function generateStaticParams() {
  return destinations.map((d) => ({ id: d.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!destinationById[id]) notFound();
  return <DestinationPage id={id} />;
}
