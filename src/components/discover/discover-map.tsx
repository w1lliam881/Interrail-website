"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GeoJSONSource, Map as MLMap } from "maplibre-gl";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Bookmark, BookmarkCheck, Plus, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { destinationById, destinations, type Tag } from "@/features/destinations/data";
import { toggleSaved, useSaved } from "@/features/saved/store";
import { tripActions, useTrips } from "@/features/trips/store";
import { latestTrip } from "@/features/trips/select";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";

const STYLE = "https://tiles.openfreemap.org/styles/positron";
const TAGS: Tag[] = ["mountains", "coast", "nature", "scenic", "city", "culture", "food", "nightlife"];

/** Explore every destination on a calm map. Saved places and places in your trip are highlighted. */
export function DiscoverMap() {
  const { t, locale } = useI18n();
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
  const [tag, setTag] = useState<Tag | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const saved = useSaved();
  const trips = useTrips();
  const trip = trips?.length ? latestTrip(trips) : null;
  const inTrip = useMemo(() => new Set(trip?.stops.map((s) => s.destinationId) ?? []), [trip]);

  const data = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: destinations
        .filter((d) => !tag || d.tags.includes(tag))
        .map((d) => ({
          type: "Feature" as const,
          properties: { id: d.id, name: d.name[locale], state: inTrip.has(d.id) ? "trip" : saved.includes(d.id) ? "saved" : "none" },
          geometry: { type: "Point" as const, coordinates: [d.lon, d.lat] },
        })),
    }),
    [tag, locale, inTrip, saved],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !el.current) return;
      maplibre.setWorkerUrl(new URL("/maplibre/maplibre-gl-worker.mjs", window.location.origin).href);
      const map = new maplibre.Map({ container: el.current, style: STYLE, center: [12, 50], zoom: 3.6, attributionControl: false, cooperativeGestures: true });
      map.addControl(new maplibre.AttributionControl({ compact: true }), "bottom-right");
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      mapRef.current = map;
      map.on("load", () => {
        el.current?.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
        for (const layer of map.getStyle().layers ?? []) {
          try {
            if (layer.type === "background") map.setPaintProperty(layer.id, "background-color", "#EFEBE1");
            else if (layer.type === "fill" && /water/.test(layer.id)) map.setPaintProperty(layer.id, "fill-color", "#C9D6D0");
            else if (layer.type === "symbol" && /poi|housenumber|transportation_name|state/.test(layer.id)) map.setLayoutProperty(layer.id, "visibility", "none");
            else if (layer.type === "symbol" && map.getLayoutProperty(layer.id, "text-field"))
              map.setLayoutProperty(layer.id, "text-field", ["coalesce", ["get", `name:${locale}`], ["get", "name:latin"], ["get", "name"]]);
          } catch {}
        }
        map.addSource("places", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({
          id: "places", type: "circle", source: "places",
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 4.5, 7, 8],
            "circle-color": ["match", ["get", "state"], "trip", "#B34A25", "saved", "#D9B98C", "#243D32"],
            "circle-stroke-color": "#fff", "circle-stroke-width": 1.5,
          },
        });
        map.addLayer({
          id: "labels", type: "symbol", source: "places", minzoom: 4.6,
          layout: { "text-field": ["get", "name"], "text-size": 12, "text-offset": [0, 1.1], "text-anchor": "top", "text-font": ["Noto Sans Regular"] },
          paint: { "text-color": "#14201A", "text-halo-color": "#FAF8F3", "text-halo-width": 1.5 },
        });
        map.on("click", "places", (e) => {
          const id = e.features?.[0]?.properties?.id as string | undefined;
          if (id) setSel(id);
        });
        map.on("mouseenter", "places", () => (map.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", "places", () => (map.getCanvas().style.cursor = ""));
        setReady(true);
      });
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  useEffect(() => {
    if (ready) (mapRef.current?.getSource("places") as GeoJSONSource | undefined)?.setData(data);
  }, [ready, data]);

  const d = sel ? destinationById[sel] : null;
  return (
    <div className="relative">
      <div className="flex flex-wrap gap-1.5">
        {[null, ...TAGS].map((tg) => (
          <button key={tg ?? "all"} onClick={() => setTag(tg)} aria-pressed={tag === tg} className={cn("rounded-full px-3 py-1.5 text-sm transition-colors", tag === tg ? "bg-night text-white" : "text-ink hover:bg-night/5")}>
            {tg ? t.tags[tg] : t.app.picker.all}
          </button>
        ))}
      </div>
      <div className="relative mt-4 h-[70svh] min-h-[420px] overflow-hidden rounded-sm border border-line bg-[#EFEBE1]">
        <div ref={el} className="h-full w-full" role="region" aria-label={t.discover.mapTitle} />
        <p className="pointer-events-none absolute left-3 top-3 flex items-center gap-3 rounded-full bg-paper/95 px-3 py-1.5 text-xs text-ink shadow-soft">
          <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-signal" /> {t.discover.legendTrip}</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-sand" /> {t.discover.legendSaved}</span>
        </p>
        <AnimatePresence>
          {d && (
            <motion.aside
              key={d.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className="absolute inset-x-3 bottom-3 overflow-hidden rounded-md bg-paper shadow-lift sm:inset-x-auto sm:left-3 sm:w-[22rem]"
            >
              <div className="relative">
                <Photo id={d.id} alt={d.name[locale]} className="[&>div]:aspect-[16/9]" sizes="352px" />
                <button onClick={() => setSel(null)} className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-night/50 text-white" aria-label={t.a11y.close}><X className="size-4" aria-hidden /></button>
              </div>
              <div className="p-4">
                <p className="text-xs text-muted">{d.country[locale]}</p>
                <h3 className="font-serif text-2xl text-night">{d.name[locale]}</h3>
                {d.line && <p className="mt-1 text-sm text-ink/80">{d.line[locale]}</p>}
                <p className="mt-2 flex flex-wrap gap-1.5">{d.tags.map((x) => <span key={x} className="text-xs text-muted">#{t.tags[x]}</span>)}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Link href={`/app/discover/${d.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-night px-4 py-2 text-sm font-medium text-white hover:bg-forest">{t.discover.read} <ArrowRight className="size-3.5" aria-hidden /></Link>
                  <button onClick={() => toggleSaved(d.id)} aria-pressed={saved.includes(d.id)} className="inline-flex items-center gap-1.5 rounded-full border border-night/20 px-3.5 py-2 text-sm text-night hover:border-night">
                    {saved.includes(d.id) ? <BookmarkCheck className="size-4 text-signal" aria-hidden /> : <Bookmark className="size-4" aria-hidden />} {saved.includes(d.id) ? t.guide.saved : t.guide.save}
                  </button>
                  {trip && !inTrip.has(d.id) && (
                    <button onClick={() => { tripActions.addStop(trip.id, d.id); toast(t.discover.added(d.name[locale], trip.name)); }} className="inline-flex items-center gap-1 text-sm text-night underline decoration-line underline-offset-4 hover:decoration-signal">
                      <Plus className="size-3.5" aria-hidden /> {t.discover.addToTrip(trip.name)}
                    </button>
                  )}
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
