"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import { Scan } from "lucide-react";
import type { GeoJSONSource, Map as MLMap, Marker } from "maplibre-gl";
import { routeGeometry } from "@/features/trips/route";
import { cn } from "@/lib/utils";

export type MapPoint = { lat: number; lon: number; label: string; sub?: string };
export type MapLeg = { label: string; night?: boolean; rough?: boolean };
export type NetworkLine = { coords: [number, number][]; night: boolean };
export type LegGeometry = { coords: [number, number][]; kind: "indicative" | "estimated" | "verified" | "user" | "unavailable" };
/** Extra point markers (e.g. Hidden Gems along the route). */
export type MapExtra = { id: string; lat: number; lon: number; label: string; kind?: "gem" | "saved" | "food"; active?: boolean };
export type MapLegendLabels = { rail: string; estimated: string; user: string };

type Box = { x1: number; y1: number; x2: number; y2: number };
const hit = (a: Box, b: Box) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;

/** Midpoint by distance along a leg's own geometry – so time labels sit on the drawn line. */
function midpoint(c: [number, number][]): [number, number] {
  if (c.length < 2) return c[0];
  return pathSampler(c).at(0.5);
}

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
  legend,
  fitLabel,
  messages,
  extras,
  onExtra,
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
  /** Small legend for the line styles actually on the map (replaces approxLabel). */
  legend?: MapLegendLabels;
  /** Label for the "show the whole route" control. */
  fitLabel?: string;
  messages?: { loading: string; failed: string };
  /** Extra markers (e.g. Hidden Gems along the route); clicking one calls onExtra(id). */
  extras?: MapExtra[];
  onExtra?: (id: string) => void;
}) {
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const lastFit = useRef("");
  const layoutRef = useRef<() => void>(() => {});
  const legendRef = useRef<HTMLUListElement>(null);
  const pillsRef = useRef<Marker[]>([]);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const focusRef = useRef(focus);
  focusRef.current = focus;
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const trainRef = useRef<Marker | null>(null);
  const extrasRef = useRef<Marker[]>([]);
  const onExtraRef = useRef(onExtra);
  onExtraRef.current = onExtra;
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
      map.on("error", () => { if (!readyRef.current) setStatus("failed"); });
      let raf = 0;
      const relayout = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => layoutRef.current()); };
      map.on("move", relayout);
      map.on("resize", relayout);
      map.on("load", () => {
        setStatus("ready");
        el.current?.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
        applyMapTheme(map, locale);
        if (network?.length) {
          map.addSource("network", {
            type: "geojson",
            data: {
              type: "FeatureCollection",
              features: network.map((n) => ({ type: "Feature", properties: { night: n.night }, geometry: { type: "LineString", coordinates: n.coords } })),
            },
          });
          map.addLayer({ id: "network-day", type: "line", source: "network", filter: ["==", ["get", "night"], false], paint: { "line-color": C.sand, "line-width": 1.4, "line-opacity": 0.55 } });
          map.addLayer({ id: "network-night", type: "line", source: "network", filter: ["==", ["get", "night"], true], paint: { "line-color": "#8fb0c9", "line-width": 1.6, "line-dasharray": [2, 1.5], "line-opacity": 0.8 } });
        }
        map.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({ id: "route-glow", type: "line", source: "route", paint: { "line-color": C.glow, "line-width": 10, "line-opacity": 0.22, "line-blur": 4 }, layout: { "line-cap": "round", "line-join": "round" } });
        map.addLayer({ id: "route-line", type: "line", source: "route", filter: ["all", ["!=", ["get", "kind"], "estimated"], ["!=", ["get", "kind"], "user"]], paint: { "line-color": C.line, "line-width": 2.6 }, layout: { "line-cap": "round", "line-join": "round" } });
        map.addLayer({ id: "route-user", type: "line", source: "route", filter: ["==", ["get", "kind"], "user"], paint: { "line-color": "#a7b99a", "line-width": 3 }, layout: { "line-cap": "round", "line-join": "round" } });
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

  const fit = (animate: boolean) => {
    const map = mapRef.current;
    if (!map || !points.length) return;
    import("maplibre-gl").then((maplibre) => {
      const b = new maplibre.LngLatBounds();
      points.forEach((p) => b.extend([p.lon, p.lat]));
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      map.fitBounds(b, { padding: { top: 60, bottom: 60, left: 50, right: 50 }, maxZoom: 6.5, duration: animate && !reduce ? 900 : 0 });
    });
  };

  /**
   * Show as many place names and leg times as fit without overlapping: the selected place first, then the
   * route in order; a name flips to the left of its dot before it is hidden. Dots themselves never move.
   */
  function layoutLabels() {
    const map = mapRef.current;
    if (!map) return;
    const placed: Box[] = [];
    const dots = markersRef.current.map((m) => {
      const p = map.project(m.getLngLat());
      return { m, p, box: { x1: p.x - 12, y1: p.y - 12, x2: p.x + 12, y2: p.y + 12 } };
    });
    placed.push(...dots.map((d) => d.box));
    // The legend covers part of the map: nothing should hide underneath it.
    const lg = legendRef.current, host = el.current;
    if (lg && host) {
      const a = lg.getBoundingClientRect(), o = host.getBoundingClientRect();
      placed.push({ x1: a.left - o.left - 4, y1: a.top - o.top - 4, x2: a.right - o.left + 4, y2: a.bottom - o.top + 4 });
    }
    const order = dots.map((_, i) => i).sort((a, b) => (a === focusRef.current ? -1 : b === focusRef.current ? 1 : a - b));
    for (const i of order) {
      const { m, p } = dots[i];
      const node = m.getElement();
      const em = node.querySelector("em") as HTMLElement | null;
      if (!em) continue;
      const w = em.offsetWidth, h = em.offsetHeight;
      const right: Box = { x1: p.x + 14, y1: p.y - h / 2, x2: p.x + 14 + w, y2: p.y + h / 2 };
      const left: Box = { x1: p.x - 14 - w, y1: p.y - h / 2, x2: p.x - 14, y2: p.y + h / 2 };
      const free = (b: Box) => !placed.some((x) => x !== dots[i].box && hit(x, b));
      node.classList.remove("otr-left", "otr-nolabel");
      if (free(right)) placed.push(right);
      else if (free(left)) { node.classList.add("otr-left"); placed.push(left); }
      else node.classList.add("otr-nolabel");
    }
    for (const m of pillsRef.current) {
      const node = m.getElement();
      const p = map.project(m.getLngLat());
      const w = node.offsetWidth, h = node.offsetHeight;
      const b: Box = { x1: p.x - w / 2, y1: p.y - h / 2, x2: p.x + w / 2, y2: p.y + h / 2 };
      const ok = !placed.some((x) => hit(x, b));
      node.classList.toggle("otr-hidden", !ok);
      if (ok) placed.push(b);
    }
  }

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
        const at: [number, number] = useLegs && legGeometry![i]?.coords.length > 1 ? midpoint(legGeometry![i].coords) : [(a.lon + z.lon) / 2, (a.lat + z.lat) / 2];
        return new maplibre.Marker({ element: node }).setLngLat(at).addTo(map);
      });

      // Re-frame only when the places change – not when nights or labels change – so the user's view is kept.
      const placesKey = points.map((p) => `${p.lat.toFixed(3)},${p.lon.toFixed(3)}`).join("|");
      if (points.length && placesKey !== lastFit.current) {
        lastFit.current = placesKey;
        fit(false);
      }
      layoutRef.current = layoutLabels;
      layoutLabels();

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

  // Extra markers (gems along the route): redrawn when the list or the active one changes.
  const extrasKey = (extras ?? []).map((x) => `${x.id}${x.active ? "*" : ""}`).join("|");
  useEffect(() => {
    let stop = false;
    let id: ReturnType<typeof setInterval> | undefined;
    const draw = async () => {
      const map = mapRef.current;
      if (!map || !readyRef.current || stop) return false;
      const maplibre = await import("maplibre-gl");
      extrasRef.current.forEach((m) => m.remove());
      extrasRef.current = (extras ?? []).map((x) => {
        const node = document.createElement("button");
        node.type = "button";
        node.className = `otr-gem${x.active ? " is-active" : ""}`;
        node.dataset.kind = x.kind ?? "gem";
        node.title = x.label;
        node.setAttribute("aria-label", x.label);
        node.innerHTML = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9Z"/></svg>`;
        node.addEventListener("click", (e) => { e.stopPropagation(); onExtraRef.current?.(x.id); });
        return new maplibre.Marker({ element: node }).setLngLat([x.lon, x.lat]).addTo(map);
      });
      return true;
    };
    draw().then((ok) => {
      if (ok || stop) return;
      id = setInterval(() => draw().then((done) => done && clearInterval(id)), 150);
    });
    return () => {
      stop = true;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extrasKey]);
  useEffect(() => () => extrasRef.current.forEach((m) => m.remove()), []);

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
    layoutRef.current();
    if (focus == null || !points[focus]) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.flyTo({ center: [points[focus].lon, points[focus].lat], zoom: Math.max(map.getZoom(), 5.2), duration: reduce ? 0 : 1400, essential: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  const kinds = new Set((legGeometry ?? []).map((g) => g.kind));
  return (
    <div className={cn("relative overflow-hidden bg-[#0E2433]", className)}>
      <div ref={el} className="h-full w-full" role="region" aria-label={ariaLabel} />
      {status !== "ready" && (
        <div className={cn("pointer-events-none absolute inset-0 grid place-items-center bg-[#0E2433]", status === "loading" && "animate-pulse")} aria-live="polite">
          <p className="max-w-xs px-6 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-[#8fa3b1]">{status === "failed" ? messages?.failed ?? "" : messages?.loading ?? ""}</p>
        </div>
      )}
      {legend && points.length > 1 && status === "ready" ? (
        <ul ref={legendRef} className="pointer-events-none absolute left-2 top-2 space-y-1 rounded-md border border-line bg-deep/85 px-2.5 py-2 text-[11px] text-ink/85 backdrop-blur">
          <li className="flex items-center gap-2"><span className="h-0.5 w-5 bg-night" aria-hidden />{legend.rail}</li>
          {kinds.has("estimated") && <li className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-signal" aria-hidden />{legend.estimated}</li>}
          {kinds.has("user") && <li className="flex items-center gap-2"><span className="h-[3px] w-5 bg-sage" aria-hidden />{legend.user}</li>}
        </ul>
      ) : approxLabel && points.length > 1 && status === "ready" && (
        <p className="pointer-events-none absolute left-2 top-2 rounded-full border border-line bg-deep/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-sand backdrop-blur">
          {approxLabel}
        </p>
      )}
      {interactive && fitLabel && points.length > 1 && status === "ready" && (
        <button type="button" onClick={() => fit(true)} title={fitLabel} aria-label={fitLabel}
          className="absolute right-[10px] top-[76px] z-10 grid size-[29px] place-items-center rounded border border-line bg-paper text-night hover:bg-surface">
          <Scan className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
