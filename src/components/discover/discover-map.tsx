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

import { applyMapTheme, MAP_STYLE as STYLE, mapPalette } from "@/components/map/theme";
import { useTheme } from "@/features/theme/store";
import { evaluate } from "@/features/rail/engine";
const TAGS: Tag[] = ["mountains", "coast", "nature", "scenic", "city", "culture", "food", "nightlife"];

/** Explore every destination on a calm map. Saved places and places in your trip are highlighted. */
/** Re-created when the theme changes, so the cartography always matches. */
export function DiscoverMap(props: { tall?: boolean; showTrip?: boolean; ids?: string[]; className?: string } = {}) {
  const theme = useTheme();
  return <DiscoverMapInner key={theme} {...props} />;
}

/** `ids` limits the map to a filtered set (the Discover explorer) and frames it; the map's own tag chips are then hidden. */
function DiscoverMapInner({ tall = false, showTrip = false, ids, className }: { tall?: boolean; showTrip?: boolean; ids?: string[]; className?: string } = {}) {
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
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
        .filter((d) => (ids ? ids.includes(d.id) : !tag || d.tags.includes(tag)))
        .map((d) => ({
          type: "Feature" as const,
          properties: { id: d.id, name: d.name[locale], state: inTrip.has(d.id) ? "trip" : saved.includes(d.id) ? "saved" : "none" },
          geometry: { type: "Point" as const, coordinates: [d.lon, d.lat] },
        })),
    }),
    [tag, locale, inTrip, saved, ids],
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
      let loaded = false;
      map.on("error", () => { if (!loaded) setStatus("failed"); });
      map.on("load", () => {
        loaded = true;
        setStatus("ready");
        el.current?.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
        applyMapTheme(map, locale, { corridors: true });
        map.addSource("trip", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({ id: "trip-glow", type: "line", source: "trip", paint: { "line-color": mapPalette().accent, "line-width": 9, "line-opacity": 0.25, "line-blur": 3 } });
        map.addLayer({ id: "trip-line", type: "line", source: "trip", filter: ["!=", ["get", "kind"], "estimated"], paint: { "line-color": mapPalette().route, "line-width": 2.4 }, layout: { "line-cap": "round", "line-join": "round" } });
        map.addLayer({ id: "trip-est", type: "line", source: "trip", filter: ["==", ["get", "kind"], "estimated"], paint: { "line-color": mapPalette().accent, "line-width": 2, "line-dasharray": [1.5, 1.5] } });
        map.addSource("places", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({
          id: "places", type: "circle", source: "places",
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 4.5, 7, 8],
            "circle-color": ["match", ["get", "state"], "trip", mapPalette().accent, "saved", mapPalette().saved, mapPalette().dot],
            "circle-stroke-color": mapPalette().labelHalo, "circle-stroke-width": 1.5,
          },
        });
        map.addLayer({
          id: "labels", type: "symbol", source: "places", minzoom: 4.6,
          layout: { "text-field": ["get", "name"], "text-size": 12, "text-offset": [0, 1.1], "text-anchor": "top", "text-font": ["Noto Sans Regular"] },
          paint: { "text-color": mapPalette().text, "text-halo-color": mapPalette().labelHalo, "text-halo-width": 1.5 },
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

  // A filtered set is framed so the matching places fill the map; the whole of Europe when nothing is left out.
  const idsKey = ids?.join(",") ?? "";
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !ids) return;
    const pts = ids.map((id) => destinationById[id]).filter(Boolean);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!pts.length || pts.length === destinations.length) {
      map.easeTo({ center: [12, 50], zoom: 3.6, duration: reduce ? 0 : 700 });
      return;
    }
    import("maplibre-gl").then((maplibre) => {
      const b = new maplibre.LngLatBounds();
      pts.forEach((p) => b.extend([p.lon, p.lat]));
      map.fitBounds(b, { padding: 70, maxZoom: 7, duration: reduce ? 0 : 700 });
    });
    setSel((s) => (s && ids.includes(s) ? s : null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, idsKey]);

  const tripLegs = useMemo(() => {
    if (!showTrip || !trip || !trip.stops.length) return [];
    return evaluate([trip.originId, ...trip.stops.map((x) => x.destinationId)]).legs;
  }, [showTrip, trip]);
  useEffect(() => {
    if (!ready) return;
    (mapRef.current?.getSource("trip") as GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: tripLegs.map((l) => ({ type: "Feature" as const, properties: { kind: l.status }, geometry: { type: "LineString" as const, coordinates: l.geometry } })),
    });
  }, [ready, tripLegs]);

  const d = sel ? destinationById[sel] : null;
  return (
    <div className="relative">
      {!ids && <div className="flex flex-wrap gap-1.5">
        {[null, ...TAGS].map((tg) => (
          <button key={tg ?? "all"} onClick={() => setTag(tg)} aria-pressed={tag === tg} className={cn("rounded-full px-3 py-1.5 text-sm transition-colors", tag === tg ? "bg-forest text-ivory" : "text-ink hover:bg-paper hover:text-night")}>
            {tg ? t.tags[tg] : t.app.picker.all}
          </button>
        ))}
      </div>}
      <div className={cn("relative overflow-hidden rounded-md border border-line bg-[var(--map-land)]", !ids && "mt-4", className ?? (tall ? "h-[calc(100svh-14rem)] min-h-[460px]" : "h-[70svh] min-h-[420px]"))}>
        <div ref={el} className="h-full w-full" role="region" aria-label={t.discover.mapTitle} />
        {status !== "ready" && (
          <div className={cn("pointer-events-none absolute inset-0 grid place-items-center bg-[var(--map-land)]", status === "loading" && "animate-pulse")} aria-live="polite">
            <p className="max-w-xs px-6 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{status === "failed" ? t.mapUi.failedDiscover : t.mapUi.loading}</p>
          </div>
        )}
        <MapLegend showTrip={showTrip} />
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
                <button onClick={() => setSel(null)} className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-deep/50 text-white" aria-label={t.a11y.close}><X className="size-4" aria-hidden /></button>
              </div>
              <div className="p-4">
                <p className="text-xs text-muted">{d.country[locale]}</p>
                <h3 className="font-serif text-2xl text-night">{d.name[locale]}</h3>
                {d.line && <p className="mt-1 text-sm text-ink">{d.line[locale]}</p>}
                <p className="mt-2 flex flex-wrap gap-1.5">{d.tags.map((x) => <span key={x} className="text-xs text-muted">#{t.tags[x]}</span>)}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Link href={`/app/discover/${d.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-sm font-medium text-ivory hover:bg-forest-dark">{t.discover.read} <ArrowRight className="size-3.5" aria-hidden /></Link>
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

/** Legend shared by the Discover and Map views – explains exactly what each line means. */
export function MapLegend({ showTrip }: { showTrip?: boolean }) {
  const { t } = useI18n();
  const l = t.legend;
  // Collapsed by default on small screens, where an open legend would cover most of the map.
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(window.matchMedia("(min-width: 768px)").matches), []);
  return (
    <details open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)} className="absolute left-3 top-3 w-56 max-w-[calc(100%-4.5rem)] rounded-md border border-line bg-paper/90 p-3 text-xs text-ink shadow-soft backdrop-blur">
      <summary className="meta cursor-pointer list-none text-muted">{l.title} {open ? "▴" : "▾"}</summary>
      <div className="mt-2">
      <ul className="space-y-1.5">
        <li className="flex items-center gap-2"><span className="h-0.5 w-6 bg-terracotta" aria-hidden /> {l.corridors}</li>
        <li className="flex items-center gap-2"><span className="h-px w-6 bg-[var(--color-line)]" aria-hidden /> {l.network}</li>
        <li className="flex items-center gap-2"><span className="h-px w-6 bg-rail" aria-hidden /> {l.rail}</li>
        {showTrip && <li className="flex items-center gap-2"><span className="h-0.5 w-6 bg-night" aria-hidden /> {l.route}</li>}
        {showTrip && <li className="flex items-center gap-2"><span className="w-6 border-t-2 border-dashed border-signal" aria-hidden /> {l.estimated}</li>}
        <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-night" aria-hidden /> {l.place}</li>
        <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-rail" aria-hidden /> {t.discover.legendTrip}</li>
        <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-sand" aria-hidden /> {t.discover.legendSaved}</li>
      </ul>
      <p className="mt-2 text-[10px] leading-snug text-muted">{l.note}</p>
      </div>
    </details>
  );
}
