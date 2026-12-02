/**
 * Copies shared assets into this demo before dev/build:
 *  - the MapLibre worker (from node_modules)
 *  - the reviewed, credited photo library from the main site (../public/images) – shared, not duplicated in git.
 * Works locally and on Vercel (the repository is checked out in full; set Root Directory to "demo-app").
 */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
fs.mkdirSync(path.join(root, "public/maplibre"), { recursive: true });
fs.copyFileSync(path.join(root, "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs"), path.join(root, "public/maplibre/maplibre-gl-worker.mjs"));
const src = path.join(root, "..", "public", "images");
const dst = path.join(root, "public", "images");
if (fs.existsSync(src)) {
  fs.cpSync(src, dst, { recursive: true, force: false, errorOnExist: false });
  console.log("[assets] photos synced");
} else if (!fs.existsSync(dst)) {
  console.warn("[assets] ../public/images not found – photos fall back to typographic placeholders");
}
