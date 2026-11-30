import type { Map as MLMap } from "maplibre-gl";
import { edges } from "@/features/rail/network";
import { destinationById } from "@/features/destinations/data";

/** Shared cartography for every On The Rail map: midnight land, quiet water, real railways in warm red. */
export const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";

export const mapColors = {
  land: "#0e2433",
  water: "#081823",
  wood: "#10283a",
  boundary: "#3a5568",
  label: "#8fa3b1",
  labelHalo: "#0b1f2d",
  rail: "#c4452d",
  route: "#f1e8da",
  routeGlow: "#e2714a",
};

/** Our curated corridors as schematic lines (via shape points) – shown at overview zooms only. */
function corridorFeatures() {
  return {
    type: "FeatureCollection" as const,
    features: edges.flatMap((e) => {
      const a = destinationById[e.a], b = destinationById[e.b];
      if (!a || !b) return [];
      const coords: [number, number][] = [[a.lon, a.lat], ...(e.shape ?? []), [b.lon, b.lat]];
      return [{ type: "Feature" as const, properties: { night: !!e.night }, geometry: { type: "LineString" as const, coordinates: coords } }];
    }),
  };
}

export function applyMapTheme(map: MLMap, locale: string, opts: { corridors?: boolean } = {}) {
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
  if (opts.corridors && !map.getSource("otr-corridors")) {
    map.addSource("otr-corridors", { type: "geojson", data: corridorFeatures() });
    map.addLayer(
      { id: "otr-corridors-glow", type: "line", source: "otr-corridors", maxzoom: 10,
        paint: { "line-color": mapColors.routeGlow, "line-width": 5, "line-blur": 3, "line-opacity": ["interpolate", ["linear"], ["zoom"], 3, 0.18, 9, 0] } },
      firstSymbol,
    );
    map.addLayer(
      { id: "otr-corridors", type: "line", source: "otr-corridors", maxzoom: 10,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": mapColors.routeGlow, "line-width": 1.2, "line-opacity": ["interpolate", ["linear"], ["zoom"], 3, 0.75, 9, 0] } },
      firstSymbol,
    );
  }
}
