import type { Metadata } from "next";
import { Suspense } from "react";
import { CommunityFeed } from "@/components/community/feed";

export const metadata: Metadata = { title: "Community" };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <CommunityFeed />
    </Suspense>
  );
}
