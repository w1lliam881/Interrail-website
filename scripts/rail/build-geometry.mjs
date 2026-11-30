/**
 * Builds real railway geometry from Natural Earth 1:10m railroads (public domain, naturalearthdata.com).
 * Run manually (never at runtime):
 *   curl -o /tmp/ne_rail.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_railroads.geojson
 *   node scripts/rail/build-geometry.mjs /tmp/ne_rail.geojson
 * Outputs:
 *   src/features/rail/geometry.json   – for each curated edge, the line it follows on the real rail network (a → b)
 *   public/data/rail-europe.geojson   – simplified European rail network for the overview map
 * Natural Earth is generalised (1:10m): lines follow real railways but are simplified, so the result is
 * "approximately along the real tracks", not an exact route. Edges with no plausible path keep a schematic line.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const src = process.argv[2];
if (!src) throw new Error("usage: node scripts/rail/build-geometry.mjs <ne_10m_railroads.geojson>");
const BBOX = [-11, 34, 45, 71.5];
const inEu = ([x, y]) => x > BBOX[0] && x < BBOX[2] && y > BBOX[1] && y < BBOX[3];

const R = 6371;
const rad = (d) => (d * Math.PI) / 180;
const hav = ([x1, y1], [x2, y2]) => {
  const a = Math.sin(rad(y2 - y1) / 2) ** 2 + Math.cos(rad(y1)) * Math.cos(rad(y2)) * Math.sin(rad(x2 - x1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};
const lines = [];
for (const f of JSON.parse(fs.readFileSync(src, "utf8")).features) {
  const g = f.geometry;
  const parts = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
  for (const p of parts) {
    if (p.length < 2 || !p.some(inEu)) continue;
    // Split at implausibly long straight segments (train-ferry links in the source), so no line crosses open sea.
    let cur = [p[0]];
    for (let i = 1; i < p.length; i++) {
      if (hav(p[i - 1], p[i]) > 25) { if (cur.length > 1) lines.push({ coords: cur }); cur = [p[i]]; } else cur.push(p[i]);
    }
    if (cur.length > 1) lines.push({ coords: cur });
  }
}
console.log("lines", lines.length);


// Graph: vertices keyed by rounded coordinates.
const key = ([x, y]) => `${x.toFixed(4)},${y.toFixed(4)}`;
const pts = new Map(); // key -> [x,y]
const adj = new Map(); // key -> Map(key -> km)
const link = (a, b, w) => {
  if (a === b) return;
  if (!adj.has(a)) adj.set(a, new Map());
  if (!adj.has(b)) adj.set(b, new Map());
  const cur = adj.get(a).get(b);
  if (cur === undefined || w < cur) { adj.get(a).set(b, w); adj.get(b).set(a, w); }
};
const ends = [];
for (const l of lines) {
  let prev = null;
  for (const c of l.coords) {
    const k = key(c);
    pts.set(k, c);
    if (prev) link(prev, k, hav(pts.get(prev), c));
    prev = k;
  }
  ends.push(key(l.coords[0]), key(l.coords[l.coords.length - 1]));
}
// Spatial grid to snap dangling ends to nearby lines (Natural Earth has small gaps at junctions).
const CELL = 0.05;
const grid = new Map();
const cell = ([x, y]) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
for (const [k, c] of pts) { const g = cell(c); if (!grid.has(g)) grid.set(g, []); grid.get(g).push(k); }
function near(c, maxKm, exclude) {
  const [cx, cy] = [Math.floor(c[0] / CELL), Math.floor(c[1] / CELL)];
  const span = Math.ceil(maxKm / (111 * CELL * Math.cos(rad(c[1])))) + 1;
  let best = null, bd = maxKm;
  for (let i = -span; i <= span; i++) for (let j = -span; j <= span; j++) {
    for (const k of grid.get(`${cx + i},${cy + j}`) ?? []) {
      if (exclude?.has(k)) continue;
      const d = hav(c, pts.get(k));
      if (d < bd) { bd = d; best = k; }
    }
  }
  return best ? { k: best, d: bd } : null;
}
let snapped = 0;
for (const e of new Set(ends)) {
  if ((adj.get(e)?.size ?? 0) > 1) continue;
  const excl = new Set([e, ...(adj.get(e)?.keys() ?? [])]);
  const n = near(pts.get(e), 3, excl);
  if (n) { link(e, n.k, n.d * 1.2); snapped++; }
}
console.log("vertices", pts.size, "snapped ends", snapped);

// Dijkstra with a binary heap.
function shortest(from, to) {
  const dist = new Map([[from, 0]]);
  const prev = new Map();
  const heap = [[0, from]];
  const push = (it) => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0]; const last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length) {
    const [d, u] = pop();
    if (u === to) break;
    if (d > (dist.get(u) ?? Infinity)) continue;
    for (const [v, w] of adj.get(u) ?? []) {
      const nd = d + w;
      if (nd < (dist.get(v) ?? Infinity)) { dist.set(v, nd); prev.set(v, u); push([nd, v]); }
    }
  }
  if (!dist.has(to)) return null;
  const out = [];
  for (let u = to; u; u = prev.get(u)) out.push(pts.get(u));
  return { km: dist.get(to), coords: out.reverse() };
}

function simplify(coords, tol) {
  if (coords.length < 3) return coords;
  const keep = new Uint8Array(coords.length); keep[0] = keep[coords.length - 1] = 1;
  const stack = [[0, coords.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [x1, y1] = coords[a], [x2, y2] = coords[b];
    let md = 0, mi = -1;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = coords[i];
      const dx = x2 - x1, dy = y2 - y1;
      const t = dx || dy ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy))) : 0;
      const d = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return coords.filter((_, i) => keep[i]);
}
const round = (c, n) => c.map(([x, y]) => [+x.toFixed(n), +y.toFixed(n)]);

// Destinations and curated edges.
const core = JSON.parse(fs.readFileSync(path.join(ROOT, "src/features/destinations/core.json"), "utf8"));
const at = Object.fromEntries(core.map((d) => [d.id, [d.lon, d.lat]]));
const net = fs.readFileSync(path.join(ROOT, "src/features/rail/network.ts"), "utf8");
const edgeList = [...net.matchAll(/\be\("([a-z0-9-]+)", "([a-z0-9-]+)"/g)].map((m) => [m[1], m[2]]);
const snapCache = new Map();
const snap = (id) => {
  if (!snapCache.has(id)) snapCache.set(id, at[id] ? near(at[id], 25) : null);
  return snapCache.get(id);
};
const geometry = {};
const rejected = [];
for (const [a, b] of edgeList) {
  const sa = snap(a), sb = snap(b);
  if (!sa || !sb) { rejected.push(`${a}-${b} (no rail near ${!sa ? a : b})`); continue; }
  const r = shortest(sa.k, sb.k);
  const gc = hav(at[a], at[b]);
  if (!r || r.km > gc * 1.7 + 40) { rejected.push(`${a}-${b} (${r ? Math.round(r.km) + " km vs " + Math.round(gc) : "no path"})`); continue; }
  const line = round(simplify([at[a], ...r.coords, at[b]], 0.012), 3);
  geometry[`${a}|${b}`] = line;
}
fs.writeFileSync(path.join(ROOT, "src/features/rail/geometry.json"), JSON.stringify({
  source: "Natural Earth 1:10m railroads (public domain), shortest path, simplified",
  edges: geometry,
}));
console.log(`edges with geometry: ${Object.keys(geometry).length}/${edgeList.length}`);
console.log("schematic (rejected):", rejected.join("; "));

// Overview network for the map: simplified lines, European extent only.
const feats = lines.map((l) => round(simplify(l.coords, 0.015), 2)).filter((c) => c.length > 1 && !(c.length === 2 && c[0][0] === c[1][0] && c[0][1] === c[1][1]));
fs.mkdirSync(path.join(ROOT, "public/data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "public/data/rail-europe.geojson"), JSON.stringify({
  type: "FeatureCollection",
  features: [{ type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: feats } }],
}));
console.log("overview lines", feats.length, "bytes", fs.statSync(path.join(ROOT, "public/data/rail-europe.geojson")).size);
