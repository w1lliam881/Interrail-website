import type { Metadata } from "next";
import { Suspense } from "react";
import { HubPage } from "@/components/hub/hub-page";

export const metadata: Metadata = { title: "Travel Hub" };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <HubPage />
    </Suspense>
  );
}
