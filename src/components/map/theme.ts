import type { Map as MLMap } from "maplibre-gl";
import { edges } from "@/features/rail/network";
import { edgeLine } from "@/features/rail/geometry";

/** Shared cartography for every On The Rail map (Warm Earth): sand land, sage water, forest-green routes. */
export const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";

const light = {
  land: "#e6dcc9",
  water: "#b9c8c0",
  wood: "#d9d6bc",
  boundary: "#b5a58b",
  label: "#6e6152",
  labelHalo: "#f2ece2",
  rail: "#84462d",
  network: "#a8997f",
  route: "#29483c",
  routeGlow: "#b87559",
  dot: "#29483c",
  text: "#1f1c18",
  accent: "#b87559",   // the trip itself on overview maps, estimated legs
  saved: "#66765a",    // saved places
  nightLine: "#6f8fa8",// night-train connections
  userLine: "#8fa37f", // legs the traveller confirmed
};
/** Warm Earth Dark: deep forest land, dark teal water, sage routes, terracotta glow. */
const dark: typeof light = {
  land: "#24352c",
  water: "#1a2e30",
  wood: "#28392f",
  boundary: "#4a5e51",
  label: "#c9bea9",
  labelHalo: "#1b2922",
  rail: "#c98463",
  network: "#5f7064",
  route: "#b2cfa3",
  routeGlow: "#c98463",
  dot: "#b2cfa3",
  text: "#f1e7d6",
  accent: "#c98463",
  saved: "#91a281",
  nightLine: "#8fb0c9",
  userLine: "#a7b99a",
};
/** The palette for the theme in use when a map is created (maps are re-created when the theme changes). */
export const mapPalette = () => (typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "dark" ? dark : light);
export const mapColors = light;

/** Our curated connections, drawn along the real rail network where known – shown at overview zooms. */
function corridorFeatures() {
  return {
    type: "FeatureCollection" as const,
    features: edges.flatMap((e) => {
      const { coords, onRail } = edgeLine(e);
      if (coords.length < 2) return [];
      return [{ type: "Feature" as const, properties: { night: !!e.night, onRail }, geometry: { type: "LineString" as const, coordinates: coords } }];
    }),
  };
}

/** Generalised European rail network (Natural Earth 1:10m, public domain), built by scripts/rail/build-geometry.mjs. */
export const RAIL_NETWORK_URL = "/data/rail-europe.geojson";

export function applyMapTheme(map: MLMap, locale: string, opts: { corridors?: boolean } = {}) {
  const mapColors = mapPalette();
  for (const layer of map.getStyle().layers ?? []) {
    try {
      const id = layer.id;
      if (layer.type === "background") map.setPaintProperty(id, "background-color", mapColors.land);
      else if (layer.type === "fill" && /water/.test(id)) map.setPaintProperty(id, "fill-color", mapColors.water);
      else if (layer.type === "fill" && /landcover|park|wood|grass/.test(id)) map.setPaintProperty(id, "fill-color", mapColors.wood);
      else if (layer.type === "fill" && /building|landuse|pier/.test(id)) map.setLayoutProperty(id, "visibility", "none");
      else if (layer.type === "line" && /highway|road|path|pier/.test(id)) map.setLayoutProperty(id, "visibility", "none");
      else if (layer.type === "line" && /waterway/.test(id)) map.setPaintProperty(id, "line-color", mapColors.water);
      else if (layer.type === "line" && /boundary/.test(id)) map.setPaintProperty(id, "line-color", mapColors.boundary);
      else if (layer.type === "line" && /^railway/.test(id)) map.setLayoutProperty(id, "visibility", "none"); // replaced by otr-rail
      else if (layer.type === "raster") map.setLayoutProperty(id, "visibility", "none");
      else if (layer.type === "symbol" && /poi|housenumber|transportation_name|highway|road_shield|state|water_name_line/.test(id)) map.setLayoutProperty(id, "visibility", "none");
      else if (layer.type === "symbol") {
        if (map.getLayoutProperty(id, "text-field")) map.setLayoutProperty(id, "text-field", ["coalesce", ["get", `name:${locale}`], ["get", "name:latin"], ["get", "name"]]);
        map.setPaintProperty(id, "text-color", mapColors.label);
        map.setPaintProperty(id, "text-halo-color", mapColors.labelHalo);
      }
    } catch {}
  }
  // Actual railway infrastructure from OpenStreetMap (OpenMapTiles "transportation" class=rail).
  const firstSymbol = map.getStyle().layers?.find((l) => l.type === "symbol")?.id;
  if (!map.getLayer("otr-rail")) {
    map.addLayer(
      {
        id: "otr-rail",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        minzoom: 7,
        filter: ["all", ["==", ["get", "class"], "rail"], ["!", ["has", "service"]]],
        paint: {
          "line-color": mapColors.rail,
          "line-opacity": ["interpolate", ["linear"], ["zoom"], 7, 0, 9, 0.8],
          "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.8, 12, 2],
        },
      },
      firstSymbol,
    );
  }
  // Overview of the real rail network – fades out as the detailed OSM tracks fade in.
  if (!map.getSource("otr-network")) {
    map.addSource("otr-network", { type: "geojson", data: RAIL_NETWORK_URL, attribution: "Järnvägsnät/Rail network: Natural Earth" });
    map.addLayer(
      { id: "otr-network", type: "line", source: "otr-network", maxzoom: 10,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": mapColors.network,
          "line-width": ["interpolate", ["linear"], ["zoom"], 3, 0.4, 8, 1],
          "line-opacity": ["interpolate", ["linear"], ["zoom"], 3, 0.55, 8, 0.7, 9.5, 0],
        } },
      firstSymbol,
    );
  }
  if (opts.corridors && !map.getSource("otr-corridors")) {
    map.addSource("otr-corridors", { type: "geojson", data: corridorFeatures() });
    map.addLayer(
      { id: "otr-corridors-glow", type: "line", source: "otr-corridors", maxzoom: 10,
        paint: { "line-color": mapColors.routeGlow, "line-width": 5, "line-blur": 3, "line-opacity": ["interpolate", ["linear"], ["zoom"], 3, 0.18, 10, 0] } },
      firstSymbol,
    );
    map.addLayer(
      { id: "otr-corridors", type: "line", source: "otr-corridors", maxzoom: 10,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": mapColors.routeGlow, "line-width": ["interpolate", ["linear"], ["zoom"], 3, 1, 8, 2], "line-opacity": ["interpolate", ["linear"], ["zoom"], 3, 0.8, 9, 0.5, 10, 0] } },
      firstSymbol,
    );
  }
}
