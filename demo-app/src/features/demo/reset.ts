"use client";

import { reloadTrips } from "@/features/trips/store";
import { reloadDemoState } from "./store";

/** Restores the demo to its original content: clears this browser's demo data and reloads the seed. */
export function resetDemo() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith("otr.")) localStorage.removeItem(k);
    for (const k of Object.keys(sessionStorage)) if (k.startsWith("otr.")) sessionStorage.removeItem(k);
  } catch {}
  reloadTrips();
  reloadDemoState();
}
