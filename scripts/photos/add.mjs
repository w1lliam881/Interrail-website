/**
 * Adds destination photos from Wikimedia Commons. Manual data build, never run at runtime.
 *
 *   node scripts/photos/add.mjs scripts/photos/picks.json [width=1600]
 *
 * picks.json maps a destination id to a Commons file title, e.g. { "kalmar": "File:Kalmar castle (by Pudelek) 03.JPG" }.
 * Every pick must have been looked at by a person first: it has to clearly show the named place and carry a free
 * licence (CC BY, CC BY-SA, CC0 or public domain). The script stores the artist, the licence and the file page as the
 * source, downloads one rendition at the given width and writes it to public/images/destinations/<id>.jpg.
 *
 * Respectful of Wikimedia etiquette: descriptive User-Agent, batched API calls, one download at a time,
 * backoff on 429 (honouring Retry-After).
 */
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const UA = { "User-Agent": "OnTheRailDataBuild/1.0 (open-data build script; low volume)" };
const picksFile = process.argv[2];
const WIDTH = Number(process.argv[3] ?? 1600);
if (!picksFile) throw new Error("usage: node scripts/photos/add.mjs <picks.json> [width]");
const picks = JSON.parse(await fs.readFile(picksFile, "utf8"));
const file = "src/features/destinations/photos.ts";
const src = await fs.readFile(file, "utf8");
const at = src.indexOf("= {", src.indexOf("export const photos")) + 2;
const json = JSON.parse(src.slice(at).replace(/;\s*$/, ""));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FREE = /^(CC BY(-SA)? [0-9.]+|CC0|Public domain)/i;

async function get(url, kind = "json") {
  for (let i = 0; i < 8; i++) {
    const r = await fetch(url, { headers: UA });
    if (r.status === 429 || r.status >= 500) {
      const wait = Math.max((Number(r.headers.get("retry-after")) || 0) * 1000 + 1000, 5000 * 2 ** i);
      console.log(`  ${r.status} – waiting ${Math.round(wait / 1000)}s`);
      await sleep(wait);
      continue;
    }
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return kind === "json" ? r.json() : Buffer.from(await r.arrayBuffer());
  }
  throw new Error("gave up " + url);
}

const text = (html = "") => html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, " ").trim();
const entries = Object.entries(picks);
const info = new Map();
for (let i = 0; i < entries.length; i += 40) {
  const batch = entries.slice(i, i + 40);
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=${WIDTH}&titles=${encodeURIComponent(batch.map(([, t]) => t).join("|"))}`;
  const data = await get(url);
  const norm = new Map((data.query?.normalized ?? []).map((n) => [n.to, n.from]));
  for (const pg of Object.values(data.query?.pages ?? {})) {
    const ii = pg.imageinfo?.[0];
    if (ii) info.set(norm.get(pg.title) ?? pg.title, ii);
  }
  await sleep(1500);
}

let done = 0;
for (const [id, title] of entries) {
  const ii = info.get(title);
  const license = ii?.extmetadata?.LicenseShortName?.value ?? "";
  if (!ii?.thumburl) { console.log(`✗ ${id}: not found (${title})`); continue; }
  if (!FREE.test(license)) { console.log(`✗ ${id}: licence "${license}" is not free`); continue; }
  try {
    const buf = await get(ii.thumburl, "buf");
    const rel = `/images/destinations/${id}.jpg`;
    const out = await sharp(buf).rotate().resize({ width: WIDTH, withoutEnlargement: true }).jpeg({ quality: 80, progressive: true, mozjpeg: true }).toBuffer({ resolveWithObject: true });
    await fs.writeFile(path.join("public", rel), out.data);
    json[id] = { src: rel, width: out.info.width, height: out.info.height, artist: text(ii.extmetadata?.Artist?.value) || "Unknown", license, source: ii.descriptionurl };
    done++;
    console.log(`✓ ${id} ${out.info.width}×${out.info.height} (${Math.round(out.data.length / 1024)} kB) ${license}`);
  } catch (e) {
    console.log(`✗ ${id}: ${e.message}`);
  }
  await sleep(1200);
}
await fs.writeFile(file, src.slice(0, at) + JSON.stringify(json, null, 2) + ";\n");
console.log(`done: ${done} added`);
