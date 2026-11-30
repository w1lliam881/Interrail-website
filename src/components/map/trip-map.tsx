"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import type { GeoJSONSource, Map as MLMap, Marker } from "maplibre-gl";
import { routeGeometry } from "@/features/trips/route";
import { cn } from "@/lib/utils";

export type MapPoint = { lat: number; lon: number; label: string };

const STYLE = "https://tiles.openfreemap.org/styles/positron";
const C = { paper: "#EFEBE1", water: "#C9D6D0", line: "#243D32", signal: "#C4552D", sand: "#D9B98C" };

/** Cumulative-distance lookup so the train moves at constant speed along the geometry. */
function pathSampler(coords: [number, number][]) {
  const cum = [0];
  for (let i = 1; i < coords.length; i++) {
    const [x1, y1] = coords[i - 1], [x2, y2] = coords[i];
    cum.push(cum[i - 1] + Math.hypot(x2 - x1, (y2 - y1) * 1.4));
  }
  const total = cum[cum.length - 1] || 1;
  return {
    total,
    at(t: number): [number, number] {
      const d = t * total;
      let i = cum.findIndex((c) => c >= d);
      if (i <= 0) return coords[0];
      const f = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
      return [coords[i - 1][0] + (coords[i][0] - coords[i - 1][0]) * f, coords[i - 1][1] + (coords[i][1] - coords[i - 1][1]) * f];
    },
  };
}

function tintStyle(map: MLMap, locale: string) {
  for (const layer of map.getStyle().layers ?? []) {
    try {
      if (layer.type === "symbol" && /state|poi|housenumber|transportation_name|water_name_line/.test(layer.id)) {
        map.setLayoutProperty(layer.id, "visibility", "none");
        continue;
      }
      if (layer.type === "symbol" && map.getLayoutProperty(layer.id, "text-field"))
        map.setLayoutProperty(layer.id, "text-field", ["coalesce", ["get", `name:${locale}`], ["get", "name:latin"], ["get", "name"]]);
      if (layer.type === "background") map.setPaintProperty(layer.id, "background-color", C.paper);
      else if (layer.type === "fill" && /water/.test(layer.id)) map.setPaintProperty(layer.id, "fill-color", C.water);
      else if (layer.type === "fill" && /landcover|park|wood|grass/.test(layer.id)) map.setPaintProperty(layer.id, "fill-color", "#E3E4D6");
      else if (layer.type === "symbol" && /place|label/.test(layer.id)) map.setPaintProperty(layer.id, "text-color", "#5E6A62");
    } catch {}
  }
}

export function TripMap({
  points,
  focus,
  className,
  interactive = true,
  ariaLabel,
  approxLabel,
  locale = "sv",
  controlsTop = false,
  onSelect,
}: {
  points: MapPoint[];
  focus?: number | null;
  className?: string;
  interactive?: boolean;
  ariaLabel: string;
  approxLabel?: string;
  locale?: string;
  /** Put attribution in the top-right corner (when the bottom edge is covered by UI). */
  controlsTop?: boolean;
  /** Called with the point index when a marker is clicked. */
  onSelect?: (index: number) => void;
}) {
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const focusRef = useRef(focus);
  focusRef.current = focus;
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const trainRef = useRef<Marker | null>(null);
  const rafRef = useRef<number>(0);
  const readyRef = useRef(false);
  const key = points.map((p) => `${p.lat},${p.lon}`).join("|");

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !el.current) return;
      // Bundlers break MapLibre's import.meta.url worker lookup; serve the worker from /public instead.
      maplibre.setWorkerUrl(new URL("/maplibre/maplibre-gl-worker.mjs", window.location.origin).href);
      const map = new maplibre.Map({
        container: el.current,
        style: STYLE,
        center: [12, 50],
        zoom: 3.4,
        interactive,
        attributionControl: false,
        cooperativeGestures: interactive,
      });
      map.addControl(new maplibre.AttributionControl({ compact: true }), controlsTop ? "top-right" : "bottom-right");
      if (interactive) map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      mapRef.current = map;
      const compact = () => el.current?.classList.toggle("otr-compact", (el.current?.clientWidth ?? 999) < 560);
      compact();
      map.on("resize", compact);
      map.on("load", () => {
        tintStyle(map, locale);
        map.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({ id: "route-casing", type: "line", source: "route", paint: { "line-color": "#fff", "line-width": 7, "line-opacity": 0.9 }, layout: { "line-cap": "round", "line-join": "round" } });
        map.addLayer({ id: "route-line", type: "line", source: "route", paint: { "line-color": C.line, "line-width": 3 }, layout: { "line-cap": "round", "line-join": "round" } });
        readyRef.current = true;
      });
    })();
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
      mapRef.current?.remove();
      mapRef.current = null;
      readyRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive, locale]);

  // Draw route, markers and train whenever the points change.
  useEffect(() => {
    let stop = false;
    const draw = async () => {
      const map = mapRef.current;
      if (!map || !readyRef.current || stop) return;
      const maplibre = await import("maplibre-gl");
      const coords = routeGeometry(points);
      (map.getSource("route") as GeoJSONSource | undefined)?.setData({
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: points.length > 1 ? coords : [] },
      });

      markersRef.current.forEach((m) => m.remove());
      markersRef.current = points.map((p, i) => {
        const node = document.createElement("div");
        node.className = "otr-stop";
        node.dataset.origin = i === 0 ? "true" : "false";
        node.innerHTML = `<span>${i === 0 ? "" : i}</span><em>${p.label.replace(/[<>&]/g, "")}</em>`;
        node.addEventListener("click", () => onSelectRef.current?.(i));
        if (onSelectRef.current) node.style.cursor = "pointer";
        if (focusRef.current === i) node.classList.add("is-active");
        return new maplibre.Marker({ element: node }).setLngLat([p.lon, p.lat]).addTo(map);
      });

      if (points.length) {
        const b = new maplibre.LngLatBounds();
        points.forEach((p) => b.extend([p.lon, p.lat]));
        map.fitBounds(b, { padding: { top: 60, bottom: 60, left: 50, right: 50 }, maxZoom: 6.5, duration: 0 });
      }

      cancelAnimationFrame(rafRef.current);
      trainRef.current?.remove();
      trainRef.current = null;
      if (points.length < 2) return;

      const train = document.createElement("div");
      train.className = "otr-train";
      train.setAttribute("aria-hidden", "true");
      train.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 21l-2-3M15 21l2-3"/><circle cx="9" cy="14" r=".5"/><circle cx="15" cy="14" r=".5"/></svg>`;
      const path = pathSampler(coords);
      trainRef.current = new maplibre.Marker({ element: train }).setLngLat(coords[0]).addTo(map);

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const duration = Math.min(30000, Math.max(9000, path.total * 900));
      let start = 0;
      const tick = (ts: number) => {
        if (!start) start = ts;
        const cycle = duration + 1200;
        const t = Math.min(1, ((ts - start) % cycle) / duration);
        trainRef.current?.setLngLat(path.at(t));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    };
    const map = mapRef.current;
    if (map && readyRef.current) draw();
    else {
      const id = setInterval(() => {
        if (mapRef.current && readyRef.current) {
          clearInterval(id);
          draw();
        }
      }, 100);
      return () => {
        stop = true;
        clearInterval(id);
      };
    }
    return () => {
      stop = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, locale]);

  // Fly to a focused stop (used by the scroll story).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m, i) => m.getElement().classList.toggle("is-active", i === focus));
    if (focus == null || !points[focus]) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.flyTo({ center: [points[focus].lon, points[focus].lat], zoom: Math.max(map.getZoom(), 5.2), duration: reduce ? 0 : 1400, essential: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  return (
    <div className={cn("relative overflow-hidden bg-[#EFEBE1]", className)}>
      <div ref={el} className="h-full w-full" role="region" aria-label={ariaLabel} />
      {approxLabel && points.length > 1 && (
        <p className="pointer-events-none absolute left-2 top-2 rounded-full bg-white/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-muted backdrop-blur">
          {approxLabel}
        </p>
      )}
    </div>
  );
}
