"use client";

import { useEffect, useState } from "react";
import { detailsSchema, type DestinationDetails } from "./details";

const cache = new Map<string, DestinationDetails | null>();

/** Loads /data/destinations/<id>.json once per session; validates it; null when missing. */
export function useDestinationDetails(id: string | null) {
  const [data, setData] = useState<DestinationDetails | null | undefined>(id ? cache.get(id) : null);
  useEffect(() => {
    if (!id) return;
    if (cache.has(id)) return setData(cache.get(id));
    let live = true;
    fetch(`/data/destinations/${id}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const parsed = j ? detailsSchema.safeParse(j) : null;
        const v = parsed?.success ? parsed.data : null;
        cache.set(id, v);
        if (live) setData(v);
      })
      .catch(() => live && setData(null));
    return () => {
      live = false;
    };
  }, [id]);
  return data;
}
