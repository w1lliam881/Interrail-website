import { notFound } from "next/navigation";
import { journeyById, journeys } from "@/features/journeys/journeys";
import { JourneyDetail } from "@/components/journeys/journey-detail";

export function generateStaticParams() {
  return journeys.map((j) => ({ id: j.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!journeyById[id]) notFound();
  return <JourneyDetail id={id} />;
}
