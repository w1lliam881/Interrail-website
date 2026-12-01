"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GeoJSONSource, Map as MLMap, Marker } from "maplibre-gl";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Clock, TrainFront, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import { useDemo } from "@/features/demo/store";
import type { FeedEntry } from "@/features/explore/feed";
import { gemKind, monthRanges, priceSymbol } from "@/features/explore/meta";
import { journeyFacts } from "@/components/journeys/use-journey";
import { applyMapTheme, MAP_STYLE } from "@/components/map/theme";
import { AddToTripButton, SaveButton } from "@/components/actions/item-actions";
import { Photo } from "@/components/ui/photo";
import { StatusTag } from "@/components/ui/status-tag";
import { cn } from "@/lib/utils";
import { entryView } from "./entry";
import { exploreCopy } from "./copy";

export type MapLayer = "destination" | "gem" | "food" | "experience" | "route" | "saved";
const LAYERS: MapLayer[] = ["destination", "gem", "food", "experience", "route", "saved"];
const SWATCH: Record<MapLayer, string> = { destination: "#f1e8da", gem: "#c4452d", food: "#a7845a", experience: "#142c3b", route: "#6b8ca6", saved: "#6b8ca6" };

/** Which layer an entry is drawn on (saved wins, so saved places stand out). */
function layerOf(e: FeedEntry, saved: Set<string>): MapLayer | null {
  if (saved.has(e.key)) return "saved";
  if (e.type === "destination") return "destination";
  if (e.type === "gem") return gemKind(e.gem);
  if (e.type === "journey") return "route";
  return null; // posts & stories are shown through their place
}

/**
 * Interactive Explore map: destinations (circle layer), gems / food / experiences / saved places (HTML markers,
 * `.otr-gem[data-kind]`), curated rail journeys (lines + start markers). Click → info panel with real actions.
 */
export function ExploreMap({ entries, focusKey, onFocus }: { entries: FeedEntry[]; focusKey: string | null; onFocus: (key: string | null) => void }) {
  const c = useCopy(exploreCopy);
  const { t, locale } = useI18n();
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markers = useRef<Marker[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [layers, setLayers] = useState<Set<MapLayer>>(() => new Set(LAYERS));
  const savedKeys = useDemo((s) => s.saved);
  const saved = useMemo(() => new Set(savedKeys.map((x) => x.key)), [savedKeys]);

  // Posts/stories point at a place: resolve the focus to something drawn on the map.
  const byKey = useMemo(() => new Map(entries.map((e) => [e.key, e])), [entries]);
  const resolvedFocus = useMemo(() => {
    if (!focusKey) return null;
    if (byKey.has(focusKey) && byKey.get(focusKey)!.type !== "post" && byKey.get(focusKey)!.type !== "story") return focusKey;
    const e = byKey.get(focusKey);
    if (e?.type === "post" && e.post.gemId) return `gem:${e.post.gemId}`;
    if (e?.destinationId) return `destination:${e.destinationId}`;
    return focusKey;
  }, [focusKey, byKey]);

  const visible = useMemo(() => {
    return entries.filter((e) => {
      const l = layerOf(e, saved);
      return l && layers.has(l) && e.lat != null;
    });
  }, [entries, saved, layers]);
  // The focused item is always drawn, even if its layer is off or filtered out.
  const focusEntry = resolvedFocus ? byKey.get(resolvedFocus) ?? null : null;

  // ── Map init ──
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !el.current) return;
      maplibre.setWorkerUrl(new URL("/maplibre/maplibre-gl-worker.mjs", window.location.origin).href);
      const map = new maplibre.Map({ container: el.current, style: MAP_STYLE, center: [12, 49], zoom: 3.7, attributionControl: false });
      map.addControl(new maplibre.AttributionControl({ compact: true }), "bottom-right");
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      mapRef.current = map;
      let loaded = false;
      map.on("error", () => { if (!loaded) setStatus("failed"); });
      map.on("load", () => {
        loaded = true;
        applyMapTheme(map, locale, { corridors: false });
        map.addSource("journeys", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({ id: "journeys-glow", type: "line", source: "journeys", paint: { "line-color": "#6b8ca6", "line-width": 7, "line-opacity": 0.18, "line-blur": 2 } });
        map.addLayer({ id: "journeys", type: "line", source: "journeys", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#6b8ca6", "line-width": ["case", ["==", ["get", "active"], true], 3.5, 2], "line-opacity": 0.85 } });
        map.addSource("dest", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({
          id: "dest", type: "circle", source: "dest",
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, ["case", ["==", ["get", "active"], true], 8, 4.5], 8, ["case", ["==", ["get", "active"], true], 11, 8]],
            "circle-color": ["case", ["==", ["get", "active"], true], "#c4452d", "#f1e8da"],
            "circle-stroke-color": "#0b1f2d", "circle-stroke-width": 1.6,
          },
        });
        map.addLayer({
          id: "dest-labels", type: "symbol", source: "dest", minzoom: 5,
          layout: { "text-field": ["get", "name"], "text-size": 12, "text-offset": [0, 1.1], "text-anchor": "top", "text-font": ["Noto Sans Regular"] },
          paint: { "text-color": "#f1e8da", "text-halo-color": "#0b1f2d", "text-halo-width": 1.5 },
        });
        map.on("click", "dest", (ev) => {
          const key = ev.features?.[0]?.properties?.key as string | undefined;
          if (key) onFocusRef.current(key);
        });
        map.on("click", "journeys", (ev) => {
          const key = ev.features?.[0]?.properties?.key as string | undefined;
          if (key) onFocusRef.current(key);
        });
        for (const id of ["dest", "journeys"]) {
          map.on("mouseenter", id, () => (map.getCanvas().style.cursor = "pointer"));
          map.on("mouseleave", id, () => (map.getCanvas().style.cursor = ""));
        }
        setStatus("ready");
      });
    })();
    return () => {
      cancelled = true;
      markers.current.forEach((m) => m.remove());
      markers.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  const onFocusRef = useRef(onFocus);
  onFocusRef.current = onFocus;

  // ── Data → map ──
  const journeyLines = useMemo(() => {
    const out: { key: string; coords: [number, number][][] }[] = [];
    for (const e of entries) if (e.type === "journey") out.push({ key: e.key, coords: journeyFacts(e.journey).metrics.legs.map((l) => l.geometry as [number, number][]).filter((g) => g.length > 1) });
    return out;
  }, [entries]);

  useEffect(() => {
    const map = mapRef.current;
    if (status !== "ready" || !map) return;
    const dests = visible.filter((e) => e.type === "destination" && layerOf(e, saved) === "destination");
    if (focusEntry?.type === "destination" && !dests.includes(focusEntry)) dests.push(focusEntry);
    (map.getSource("dest") as GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: dests.map((e) => ({ type: "Feature" as const, properties: { key: e.key, name: e.type === "destination" ? e.d.name[locale] : "", active: e.key === resolvedFocus }, geometry: { type: "Point" as const, coordinates: [e.lon!, e.lat!] } })),
    });
    const showRoutes = layers.has("route");
    (map.getSource("journeys") as GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: journeyLines.filter((j) => showRoutes || j.key === resolvedFocus).flatMap((j) => j.coords.map((coords) => ({ type: "Feature" as const, properties: { key: j.key, active: j.key === resolvedFocus }, geometry: { type: "LineString" as const, coordinates: coords } }))),
    });

    // HTML markers for gems, food, experiences, saved places and journey starts.
    markers.current.forEach((m) => m.remove());
    markers.current = [];
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled) return;
      const list = visible.filter((e) => layerOf(e, saved) !== "destination");
      if (focusEntry && focusEntry.type !== "destination" && !list.includes(focusEntry)) list.push(focusEntry);
      for (const e of list) {
        const layer = layerOf(e, saved) ?? "gem";
        const node = document.createElement("button");
        node.type = "button";
        node.className = cn("otr-gem", e.key === resolvedFocus && "is-active");
        node.dataset.kind = layer;
        if (layer === "route") { node.style.background = "#0b1f2d"; node.style.color = "#6b8ca6"; node.style.borderColor = "#6b8ca6"; }
        node.textContent = layer === "route" ? "▸" : layer === "saved" ? "★" : layer === "food" ? "◆" : "●";
        const v = entryView(e, locale, c);
        node.setAttribute("aria-label", `${v.kindLabel}: ${v.title}`);
        node.addEventListener("click", (ev) => { ev.stopPropagation(); onFocusRef.current(e.key); });
        markers.current.push(new maplibre.Marker({ element: node }).setLngLat([e.lon!, e.lat!]).addTo(map));
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, visible, resolvedFocus, locale, journeyLines, layers]);

  // Fly to the focused item.
  useEffect(() => {
    const map = mapRef.current;
    if (status !== "ready" || !map || !focusEntry || focusEntry.lat == null) return;
    if (focusEntry.type === "journey") {
      const pts = focusEntry.journey.stops.map((s) => destinationById[s.id]).filter(Boolean);
      const lons = pts.map((p) => p.lon), lats = pts.map((p) => p.lat);
      map.fitBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], { padding: { top: 60, bottom: 260, left: 60, right: 60 }, duration: 900 });
    } else {
      map.flyTo({ center: [focusEntry.lon!, focusEntry.lat!], zoom: Math.max(map.getZoom(), 6.2), duration: 900, offset: [0, -80] });
    }
  }, [status, focusEntry]);

  const toggle = (l: MapLayer) => setLayers((s) => {
    const n = new Set(s);
    if (n.has(l)) n.delete(l); else n.add(l);
    return n;
  });

  return (
    <div className="relative h-[calc(100svh-12.5rem)] min-h-[460px] overflow-hidden border-y border-line bg-[#0e2433] sm:rounded-md sm:border md:h-[calc(100svh-11rem)]">
      <div ref={el} className="h-full w-full" role="region" aria-label={c.mapLabel} />
      {status !== "ready" && (
        <div className={cn("pointer-events-none absolute inset-0 grid place-items-center bg-[#0e2433]", status === "loading" && "animate-pulse")} aria-live="polite">
          <p className="meta text-muted">{status === "failed" ? c.mapFailed : c.mapLoading}</p>
        </div>
      )}
      {/* Layer filters */}
      <div className="absolute left-3 right-14 top-3 flex flex-col items-start gap-2">
        <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto rounded-md border border-line bg-paper/95 p-1 shadow-soft backdrop-blur" role="group" aria-label={c.mapLayers}>
          {LAYERS.map((l) => (
            <button key={l} onClick={() => toggle(l)} aria-pressed={layers.has(l)} className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors", layers.has(l) ? "bg-night text-paper" : "text-ink hover:bg-surface")}>
              <span className="size-2.5 rounded-full border border-night/50" style={{ background: SWATCH[l] }} aria-hidden />
              {c.layers[l]}
            </button>
          ))}
        </div>
        <p className="meta rounded-full bg-paper/90 px-2.5 py-1 text-muted">{c.mapCount(visible.length)}</p>
      </div>
      <AnimatePresence>{focusEntry && <InfoPanel key={focusEntry.key} entry={focusEntry} onClose={() => onFocus(null)} />}</AnimatePresence>
    </div>
  );
}

function InfoPanel({ entry, onClose }: { entry: FeedEntry; onClose: () => void }) {
  const c = useCopy(exploreCopy);
  const { t, locale } = useI18n();
  const v = entryView(entry, locale, c);
  const nf = (n: number) => n.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB");
  return (
    <motion.aside
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      className="absolute inset-x-3 bottom-3 max-h-[70%] overflow-y-auto rounded-md border border-line bg-paper shadow-lift sm:inset-x-auto sm:bottom-auto sm:left-3 sm:top-24 sm:w-[23rem]"
      aria-label={v.title}
    >
      <div className="relative">
        <Photo id={v.photo} alt={v.title} className="aspect-[16/9]" sizes="368px" />
        <button onClick={onClose} className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-shade/55 text-white backdrop-blur hover:bg-shade/75" aria-label={c.close}><X className="size-4" aria-hidden /></button>
      </div>
      <div className="p-4">
        <p className="meta text-signal">{v.kindLabel}</p>
        <h3 className="mt-1 font-serif text-2xl leading-tight text-night">{v.title}</h3>
        <p className="text-xs text-muted">{v.sub}</p>
        {v.caption && <p className="mt-2 line-clamp-3 text-sm text-ink/85">{v.caption}</p>}
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 text-xs">
          {entry.type === "destination" && (
            <>
              <div><dt className="text-muted">{c.bestTime}</dt><dd className="text-night">{monthRanges(entry.months, locale)}</dd></div>
              <div><dt className="text-muted">{c.priceLevel}</dt><dd className="flex items-center gap-1.5 text-night">{priceSymbol(entry.budget ?? 2)} <StatusTag status="estimated" /></dd></div>
            </>
          )}
          {entry.type === "gem" && (
            <>
              <div><dt className="text-muted"><TrainFront className="mr-1 inline size-3" aria-hidden />{entry.gem.station}</dt><dd className="text-night">≈ {nf(entry.gem.distanceKm)} km</dd></div>
              <div><dt className="text-muted"><Clock className="mr-1 inline size-3" aria-hidden />{c.bestTime}</dt><dd className="text-night">{monthRanges(entry.gem.months, locale)}</dd></div>
              <div><dt className="text-muted">{c.gemBudget}</dt><dd className="flex items-center gap-1.5 text-night">{priceSymbol(entry.gem.budget)} <StatusTag status="estimated" /></dd></div>
              <div><dt className="text-muted">{c.gemType}</dt><dd className="text-night">{c.gemCategory[entry.gem.category]}</dd></div>
            </>
          )}
          {entry.type === "journey" && (
            <>
              <div><dt className="text-muted">{c.layers.route}</dt><dd className="text-night">{c.stopsCount(entry.journey.stops.length)}</dd></div>
              <div><dt className="text-muted">&nbsp;</dt><dd className="text-night">{c.nightsTotal(entry.journey.stops.reduce((a, s) => a + s.nights, 0))}</dd></div>
            </>
          )}
        </dl>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link href={v.href} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-night px-4 text-sm font-medium text-paper hover:bg-pine">{c.open} <ArrowRight className="size-3.5" aria-hidden /></Link>
          {entry.ref && <AddToTripButton item={entry.ref} variant="solid" />}
          {entry.ref && <SaveButton item={entry.ref} />}
        </div>
      </div>
    </motion.aside>
  );
}
