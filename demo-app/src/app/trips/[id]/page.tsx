import { TripWorkspace } from "@/components/trips/trip-workspace";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TripWorkspace id={id} />;
}
