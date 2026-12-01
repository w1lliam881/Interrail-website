/**
 * Builds the country-selection map from Natural Earth 1:50m admin-0 countries (public domain).
 * Run manually (never at runtime):
 *   curl -o /tmp/ne_countries.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
 *   node scripts/geo/build-countries.mjs /tmp/ne_countries.geojson
 * Output: public/data/europe-countries.json – pre-projected SVG paths (Lambert azimuthal equal-area, centred on
 * Europe) clipped to the view, simplified. The same projection lives in src/features/geo/projection.ts.
 * This is the country/region SELECTION map – deliberately separate from the railway map (MapLibre).
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const src = process.argv[2];
if (!src) throw new Error("usage: node scripts/geo/build-countries.mjs <ne_50m_admin_0_countries.geojson>");

// Projection – keep in sync with src/features/geo/projection.ts
const LON0 = 12, LAT0 = 52, SCALE = 1000;
const rad = Math.PI / 180;
function project(lon, lat) {
  const l = (lon - LON0) * rad, p = lat * rad, p0 = LAT0 * rad;
  const k = Math.sqrt(2 / (1 + Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l)));
  return [k * Math.cos(p) * Math.sin(l) * SCALE, -k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l)) * SCALE];
}
// View: from Portugal/Ireland to the Black Sea, from North Africa's coast to Lapland.
const corners = [[-11, 36], [-10, 60], [34, 34.5], [36, 70], [12, 71.2], [12, 34.2], [-11.5, 50], [41, 50]].map(([a, b]) => project(a, b));
const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]);
const pad = 10;
const VB = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad];
const [x0, y0, w, h] = VB;
const x1 = x0 + w, y1 = y0 + h;

// Sutherland–Hodgman clip of a ring against the (slightly enlarged) view rectangle.
function clip(ring) {
  const m = 30;
  const edges = [
    (p) => p[0] >= x0 - m, (p) => p[0] <= x1 + m, (p) => p[1] >= y0 - m, (p) => p[1] <= y1 + m,
  ];
  const isect = (a, b, k) => {
    const v = [x0 - m, x1 + m, y0 - m, y1 + m][k];
    const i = k < 2 ? 0 : 1;
    const t = (v - a[i]) / (b[i] - a[i]);
    return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
  };
  let out = ring;
  edges.forEach((inside, k) => {
    const inp = out; out = [];
    for (let j = 0; j < inp.length; j++) {
      const cur = inp[j], prev = inp[(j + inp.length - 1) % inp.length];
      if (inside(cur)) { if (!inside(prev)) out.push(isect(prev, cur, k)); out.push(cur); }
      else if (inside(prev)) out.push(isect(prev, cur, k));
    }
  });
  return out;
}
function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop();
    let md = 0, mi = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    for (let i = a + 1; i < b; i++) {
      const [x, y] = pts[i], dx = bx - ax, dy = by - ay;
      const t = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0;
      const d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const centroid = (r) => {
  let cx = 0, cy = 0, a = 0;
  r.forEach((p, i) => { const q = r[(i + 1) % r.length]; const f = p[0] * q[1] - q[0] * p[1]; a += f; cx += (p[0] + q[0]) * f; cy += (p[1] + q[1]) * f; });
  return [cx / (3 * a), cy / (3 * a)];
};

const selectable = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, "src/features/destinations/countries.json"), "utf8"))));
const out = [];
for (const f of JSON.parse(fs.readFileSync(src, "utf8")).features) {
  const pr = f.properties;
  let cc = pr.ISO_A2_EH && pr.ISO_A2_EH !== "-99" ? pr.ISO_A2_EH : pr.ISO_A2;
  if (pr.ADMIN === "Kosovo") cc = "XK";
  if (pr.ADMIN === "Northern Cyprus") cc = "CY-N";
  const g = f.geometry;
  const polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
  const rings = [];
  for (const poly of polys) {
    const outer = poly[0];
    if (!outer.some(([lon, lat]) => lon > -30 && lon < 60 && lat > 30 && lat < 75)) continue;
    let r = clip(outer.map(([lon, lat]) => project(lon, lat)));
    if (r.length < 3) continue;
    r = simplify([...r, r[0]], 0.7).slice(0, -1);
    if (r.length < 3 || Math.abs(area(r)) < (selectable.has(cc) ? 4 : 30)) continue;
    rings.push(r);
  }
  if (!rings.length) continue;
  const big = rings.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a));
  out.push({
    cc,
    name: pr.NAME_EN ?? pr.ADMIN,
    selectable: selectable.has(cc),
    d: rings.map((r) => "M" + r.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L") + "Z").join(""),
    label: centroid(big).map((v) => Math.round(v)),
  });
}
const file = path.join(ROOT, "public/data/europe-countries.json");
fs.writeFileSync(file, JSON.stringify({ source: "Natural Earth 1:50m admin-0 (public domain)", viewBox: VB.map((v) => Math.round(v)), countries: out }));
console.log("countries", out.length, "selectable", out.filter((c) => c.selectable).length, "missing:", [...selectable].filter((c) => !out.some((o) => o.cc === c)), "bytes", fs.statSync(file).size, "viewBox", VB.map(Math.round));
