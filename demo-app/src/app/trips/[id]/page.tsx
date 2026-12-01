import { TripBuilder } from "@/components/trips/trip-builder";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TripBuilder id={id} />;
}
