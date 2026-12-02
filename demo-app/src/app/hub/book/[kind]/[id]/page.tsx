import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hubKinds, type HubKind } from "@/features/hub/catalog";
import { BookingFlow } from "@/components/hub/booking-flow";

export const metadata: Metadata = { title: "Demo booking" };

export default async function Page({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (!hubKinds.includes(kind as HubKind)) notFound();
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <BookingFlow kind={kind as HubKind} id={decodeURIComponent(id)} />
    </Suspense>
  );
}
