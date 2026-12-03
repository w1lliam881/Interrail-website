/**
 * Replaces low-resolution destination photos with larger renditions of the SAME Wikimedia Commons file
 * (same artist and licence – only the size changes). Manual data build, never run at runtime.
 *
 *   node scripts/photos/upgrade.mjs [minWidth=1600] [target=2048]
 *
 * Respectful of Wikimedia etiquette: descriptive User-Agent, batched API calls, one download at a time,
 * exponential backoff on 429.
 */
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const UA = { "User-Agent": "OnTheRailDataBuild/1.0 (open-data build script; low volume)" };
const MIN = Number(process.argv[2] ?? 1600);
const TARGET = Number(process.argv[3] ?? 2048);
const file = "src/features/destinations/photos.ts";
const src = await fs.readFile(file, "utf8");
const at = src.indexOf("= {", src.indexOf("export const photos")) + 2;
const json = JSON.parse(src.slice(at).replace(/;\s*$/, ""));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, kind = "json") {
  for (let i = 0; i < 8; i++) {
    const r = await fetch(url, { headers: UA });
    if (r.status === 429 || r.status >= 500) {
      const wait = 5000 * 2 ** i;
      console.log(`  ${r.status} – waiting ${wait / 1000}s`);
      await sleep(wait);
      continue;
    }
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return kind === "json" ? r.json() : Buffer.from(await r.arrayBuffer());
  }
  throw new Error("gave up " + url);
}

const todo = Object.entries(json).filter(([, p]) => p.width < MIN && /commons\.wikimedia\.org\/wiki\/File:/.test(p.source));
console.log(`${todo.length} photos under ${MIN}px`);
const titleOf = (p) => decodeURIComponent(p.source.split("/wiki/")[1]).replace(/_/g, " ");
const info = new Map();
for (let i = 0; i < todo.length; i += 40) {
  const batch = todo.slice(i, i + 40);
  const titles = batch.map(([, p]) => titleOf(p)).join("|");
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size&iiurlwidth=${TARGET}&titles=${encodeURIComponent(titles)}`;
  const data = await get(url);
  const norm = new Map((data.query?.normalized ?? []).map((n) => [n.to, n.from]));
  for (const pg of Object.values(data.query?.pages ?? {})) {
    const ii = pg.imageinfo?.[0];
    if (ii) info.set(norm.get(pg.title) ?? pg.title, ii);
  }
  await sleep(1500);
}

let done = 0;
for (const [id, p] of todo) {
  const ii = info.get(titleOf(p));
  if (!ii || !ii.thumburl || (ii.width ?? 0) <= p.width) continue; // original isn't larger – keep ours
  try {
    const buf = await get(ii.thumburl, "buf");
    const out = path.join("public", p.src);
    const img = sharp(buf).rotate().resize({ width: Math.min(TARGET, ii.width), withoutEnlargement: true });
    const meta = await img.clone().jpeg({ quality: 80, progressive: true, mozjpeg: true }).toBuffer({ resolveWithObject: true });
    await fs.writeFile(out, meta.data);
    json[id] = { ...p, width: meta.info.width, height: meta.info.height };
    done++;
    console.log(`✓ ${id} ${p.width} → ${meta.info.width}px (${Math.round(meta.data.length / 1024)} kB)`);
  } catch (e) {
    console.log(`✗ ${id}: ${e.message}`);
  }
  await sleep(1200);
}
await fs.writeFile(file, src.slice(0, at) + JSON.stringify(json, null, 2) + ";\n");
console.log(`done: ${done} upgraded`);
