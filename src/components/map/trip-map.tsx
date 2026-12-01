"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import type { GeoJSONSource, Map as MLMap, Marker } from "maplibre-gl";
import { routeGeometry } from "@/features/trips/route";
import { cn } from "@/lib/utils";

export type MapPoint = { lat: number; lon: number; label: string; sub?: string };
export type MapLeg = { label: string; night?: boolean; rough?: boolean };
export type NetworkLine = { from: [number, number]; to: [number, number]; night: boolean };
export type LegGeometry = { coords: [number, number][]; kind: "indicative" | "estimated" | "verified" | "user" | "unavailable" };

import { applyMapTheme, MAP_STYLE as STYLE, mapColors } from "./theme";
const C = { line: mapColors.route, glow: mapColors.routeGlow, sand: "#d8c6aa" };

/** Adds points along long segments so the train glides smoothly. */
function densify(c: [number, number][]) {
  const out: [number, number][] = [];
  c.forEach((p, i) => {
    if (i === 0) return out.push(p);
    const a = c[i - 1];
    const steps = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / 0.25));
    for (let k = 1; k <= steps; k++) out.push([a[0] + ((p[0] - a[0]) * k) / steps, a[1] + ((p[1] - a[1]) * k) / steps]);
  });
  return out;
}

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
  legs,
  network,
  showNetwork,
  legGeometry,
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
  /** Labels shown at the middle of each leg (length = points - 1). */
  legs?: MapLeg[];
  /** Optional rail network drawn underneath the route. */
  network?: NetworkLine[];
  showNetwork?: { day: boolean; night: boolean };
  /** Schematic geometry per leg (via stations); estimated legs are drawn dashed. Falls back to straight segments. */
  legGeometry?: LegGeometry[];
}) {
  const pillsRef = useRef<Marker[]>([]);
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
  const key =
    points.map((p) => `${p.lat},${p.lon},${p.label},${p.sub ?? ""}`).join("|") +
    "#" + (legs ?? []).map((l) => l.label + (l.night ? "n" : "")).join("|") +
    "#" + (legGeometry ?? []).map((g) => g.kind + g.coords.length).join("|");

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
      if (!interactive) {
        // The wrapper already names this region; a static canvas would be a duplicate landmark.
        const c = map.getCanvas();
        c.removeAttribute("role");
        c.removeAttribute("aria-label");
        c.setAttribute("aria-hidden", "true");
        c.tabIndex = -1;
      }
      const compact = () => el.current?.classList.toggle("otr-compact", (el.current?.clientWidth ?? 999) < 560);
      compact();
      map.on("resize", compact);
      map.on("load", () => {
        el.current?.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
        applyMapTheme(map, locale);
        if (network?.length) {
          map.addSource("network", {
            type: "geojson",
            data: {
              type: "FeatureCollection",
              features: network.map((n) => ({ type: "Feature", properties: { night: n.night }, geometry: { type: "LineString", coordinates: [n.from, n.to] } })),
            },
          });
          map.addLayer({ id: "network-day", type: "line", source: "network", filter: ["==", ["get", "night"], false], paint: { "line-color": C.sand, "line-width": 1.4, "line-opacity": 0.55 } });
          map.addLayer({ id: "network-night", type: "line", source: "network", filter: ["==", ["get", "night"], true], paint: { "line-color": "#8fb0c9", "line-width": 1.6, "line-dasharray": [2, 1.5], "line-opacity": 0.8 } });
        }
        map.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({ id: "route-glow", type: "line", source: "route", paint: { "line-color": C.glow, "line-width": 10, "line-opacity": 0.22, "line-blur": 4 }, layout: { "line-cap": "round", "line-join": "round" } });
        map.addLayer({ id: "route-line", type: "line", source: "route", filter: ["!=", ["get", "kind"], "estimated"], paint: { "line-color": C.line, "line-width": 2.6 }, layout: { "line-cap": "round", "line-join": "round" } });
        map.addLayer({ id: "route-estimated", type: "line", source: "route", filter: ["==", ["get", "kind"], "estimated"], paint: { "line-color": C.glow, "line-width": 2.2, "line-dasharray": [1.5, 1.5] }, layout: { "line-cap": "round" } });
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
      const useLegs = legGeometry && legGeometry.length === points.length - 1 && points.length > 1;
      const coords: [number, number][] = useLegs ? legGeometry!.flatMap((g, i) => (i ? g.coords.slice(1) : g.coords)) : routeGeometry(points);
      (map.getSource("route") as GeoJSONSource | undefined)?.setData({
        type: "FeatureCollection",
        features: points.length < 2 ? [] : useLegs
          ? legGeometry!.map((g) => ({ type: "Feature" as const, properties: { kind: g.kind }, geometry: { type: "LineString" as const, coordinates: g.coords } }))
          : [{ type: "Feature" as const, properties: { kind: "indicative" }, geometry: { type: "LineString" as const, coordinates: coords } }],
      });

      markersRef.current.forEach((m) => m.remove());
      markersRef.current = points.map((p, i) => {
        const node = document.createElement("div");
        node.className = "otr-stop";
        node.dataset.origin = i === 0 ? "true" : "false";
        const esc = (x: string) => x.replace(/[<>&]/g, "");
        node.innerHTML = `<span>${i === 0 ? "" : i}</span><em><b>${esc(p.label)}</b>${p.sub ? `<small>${esc(p.sub)}</small>` : ""}</em>`;
        node.addEventListener("click", () => onSelectRef.current?.(i));
        if (onSelectRef.current) node.style.cursor = "pointer";
        if (focusRef.current === i) node.classList.add("is-active");
        return new maplibre.Marker({ element: node }).setLngLat([p.lon, p.lat]).addTo(map);
      });

      pillsRef.current.forEach((m) => m.remove());
      pillsRef.current = (legs ?? []).slice(0, Math.max(0, points.length - 1)).map((l, i) => {
        const a = points[i], z = points[i + 1];
        const node = document.createElement("div");
        node.className = "otr-pill";
        if (l.night) node.dataset.night = "true";
        if (l.rough) node.dataset.rough = "true";
        node.textContent = l.label;
        node.addEventListener("click", () => onSelectRef.current?.(i + 1));
        return new maplibre.Marker({ element: node }).setLngLat([(a.lon + z.lon) / 2, (a.lat + z.lat) / 2]).addTo(map);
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
      const path = pathSampler(densify(coords));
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

  // Toggle rail network layers.
  useEffect(() => {
    const apply = () => {
      const map = mapRef.current;
      if (!map || !readyRef.current) return false;
      for (const [id, on] of [["network-day", showNetwork?.day], ["network-night", showNetwork?.night]] as const)
        if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
      return true;
    };
    if (apply()) return;
    const t = setInterval(() => apply() && clearInterval(t), 150);
    return () => clearInterval(t);
  }, [showNetwork?.day, showNetwork?.night]);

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
    <div className={cn("relative overflow-hidden bg-[#0E2433]", className)}>
      <div ref={el} className="h-full w-full" role="region" aria-label={ariaLabel} />
      {approxLabel && points.length > 1 && (
        <p className="pointer-events-none absolute left-2 top-2 rounded-full bg-white/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-muted backdrop-blur">
          {approxLabel}
        </p>
      )}
    </div>
  );
}
