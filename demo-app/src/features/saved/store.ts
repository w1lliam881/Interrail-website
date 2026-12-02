"use client";

/**
 * Saved destinations – a thin view on the demo's shared saved list (`@/features/demo/store`),
 * kept so components from the main site keep working unchanged.
 */
import { useMemo } from "react";
import { demo, useDemo } from "@/features/demo/store";

export function toggleSaved(id: string) {
  demo.toggleSave({ kind: "destination", id });
}

export function useSaved(): string[] {
  const saved = useDemo((s) => s.saved);
  return useMemo(() => saved.filter((x) => x.key.startsWith("destination:")).map((x) => x.key.slice(12)), [saved]);
}
