"use client";

import { StatusPage } from "@/components/layout/status-page";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <StatusPage kind="error" onRetry={reset} />;
}
