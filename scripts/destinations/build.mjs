/**
 * Builds the destination dataset from open sources (run manually, never at runtime):
 *   - Wikipedia (en/sv): page summary (CC BY-SA 4.0 – attributed in the UI), coordinates, lead image, sv title
 *   - Wikidata (CC0): official website, population, Wikivoyage links, notable places (attractions) in the destination
 * Usage: NODE_USE_ENV_PROXY=1 node scripts/destinations/build.mjs   (proxy var only needed behind a proxy)
 * Output: src/features/destinations/generated.json (+ image candidates list for manual verification)
 * Respectful of Wikimedia API etiquette: batched requests, descriptive User-Agent, retry with backoff on 429.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const UA = { "User-Agent": "OnTheRailDataBuild/1.0 (open-data build script; low volume)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 6) {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { headers: { ...UA, Accept: "application/json" } });
    if (res.status === 429 || res.status >= 500) {
      const wait = (Number(res.headers.get("retry-after")) || 10) * 1000 + 1500;
      console.log(`  ${res.status}, waiting ${wait / 1000}s`);
      await sleep(wait);
      continue;
    }
    if (!res.ok) throw new Error(`${res.status} ${url.slice(0, 120)}`);
    try {
      return JSON.parse(await res.text());
    } catch {
      console.log("  invalid JSON, retrying");
      await sleep(8000);
    }
  }
  throw new Error("gave up " + url.slice(0, 120));
}
const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

const catalog = fs
  .readFileSync(path.join(ROOT, "scripts/destinations/catalog.tsv"), "utf8")
  .split("\n")
  .filter((l) => l.trim() && !l.startsWith("#"))
  .map((l) => {
    const [id, wiki, sv, en, cc, region, tags] = l.split("\t");
    return { id, wiki, sv, en, cc, region, tags: tags.split(",") };
  });

// Resumable: progress is cached so an interrupted run continues where it stopped.
const CACHE = path.join(ROOT, "scripts/destinations/.cache.json");
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : { done: {}, out: {} };
const save = () => fs.writeFileSync(CACHE, JSON.stringify(cache));
const out = cache.out;
const step = async (key, fn) => {
  if (cache.done[key]) return;
  await fn();
  cache.done[key] = true;
  save();
  console.log("done", key);
};
// 1. English Wikipedia: summary, coordinates, lead image, Wikidata id, Swedish title
// Steps are keyed by their members, so appending to the catalog only fetches the new places.
const gkey = (g) => g.map((c) => c.id).join(",");
for (const group of chunks(catalog.filter((c) => !out[c.id]?.lat), 20)) await step(`en:${gkey(group)}`, async () => {
  const q = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", redirects: "1", titles: group.map((c) => c.wiki).join("|"),
    prop: "pageprops|coordinates|pageimages|extracts|langlinks", ppprop: "wikibase_item", piprop: "name", colimit: "max", pilimit: "max",
    exintro: "1", explaintext: "1", exsentences: "3", exlimit: "max", lllang: "sv", lllimit: "max",
  });
  const d = await get("https://en.wikipedia.org/w/api.php?" + q);
  const norm = new Map();
  for (const n of [...(d.query.normalized ?? []), ...(d.query.redirects ?? [])]) norm.set(n.from, n.to);
  for (const c of group) {
    let t = c.wiki;
    while (norm.has(t)) t = norm.get(t);
    const p = d.query.pages.find((x) => x.title === t);
    if (!p || p.missing) { console.error("missing page", c.wiki); continue; }
    out[c.id] = {
      qid: p.pageprops?.wikibase_item ?? null,
      lat: p.coordinates?.[0]?.lat ?? null,
      lon: p.coordinates?.[0]?.lon ?? null,
      image: p.pageimage ?? null,
      enTitle: p.title,
      svTitle: p.langlinks?.[0]?.title ?? null,
      summary: { en: p.extract ?? null, sv: null },
    };
  }
  await sleep(500);
});
// 2. Swedish Wikipedia summaries
const sv = catalog.filter((c) => out[c.id]?.svTitle && !out[c.id].summary?.sv);
for (const group of chunks(sv, 20)) await step(`sv:${gkey(group)}`, async () => {
  const q = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", redirects: "1", titles: group.map((c) => out[c.id].svTitle).join("|"),
    prop: "extracts", exintro: "1", explaintext: "1", exsentences: "3", exlimit: "max",
  });
  const d = await get("https://sv.wikipedia.org/w/api.php?" + q);
  const norm = new Map();
  for (const n of [...(d.query.normalized ?? []), ...(d.query.redirects ?? [])]) norm.set(n.from, n.to);
  for (const c of group) {
    let t = out[c.id].svTitle;
    while (norm.has(t)) t = norm.get(t);
    const p = d.query.pages.find((x) => x.title === t);
    if (p?.extract) out[c.id].summary.sv = p.extract;
  }
  await sleep(500);
});
// 3. Wikidata: website, population, Wikivoyage
const withQ = catalog.filter((c) => out[c.id]?.qid && out[c.id].wikivoyage === undefined);
for (const group of chunks(withQ, 50)) await step(`wd:${gkey(group)}`, async () => {
  const ids = group.map((c) => out[c.id].qid).join("|");
  const d = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|sitelinks&sitefilter=enwikivoyage|svwikivoyage&ids=${ids}`);
  for (const c of group) {
    const e = d.entities[out[c.id].qid];
    const claim = (p) => e?.claims?.[p]?.find((x) => x.rank !== "deprecated")?.mainsnak?.datavalue?.value;
    const pops = (e?.claims?.P1082 ?? []).filter((x) => x.rank !== "deprecated");
    const pop = (pops.find((x) => x.rank === "preferred") ?? pops[pops.length - 1])?.mainsnak?.datavalue?.value?.amount;
    out[c.id].website = typeof claim("P856") === "string" ? claim("P856") : null;
    out[c.id].population = pop ? Math.round(Number(pop)) : null;
    out[c.id].wikivoyage = { en: e?.sitelinks?.enwikivoyage?.title ?? null, sv: e?.sitelinks?.svwikivoyage?.title ?? null };
  }
  await sleep(500);
});
// 3b. Coordinates from Wikidata (P625) where the Wikipedia article has none (e.g. Sorrento, Assisi).
const noCoord = catalog.filter((c) => out[c.id]?.qid && !out[c.id].lat);
if (noCoord.length) {
  const d = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${noCoord.map((c) => out[c.id].qid).join("|")}`);
  for (const c of noCoord) {
    const v = d.entities?.[out[c.id].qid]?.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
    if (v) { out[c.id].lat = v.latitude; out[c.id].lon = v.longitude; }
  }
  save();
}
// 4. Notable places near each destination: Wikipedia geosearch (pages within a radius, with their Wikidata ids),
//    then Wikidata entities for type, status and popularity. Kept: tourist-relevant types, not demolished/closed,
//    ranked by the number of Wikipedia language editions (sitelinks). No SPARQL – the endpoint times out too often.
const TYPES = new Set(("Q33506 Q207694 Q570116 Q23413 Q2977 Q16560 Q22698 Q174782 Q12280 Q16970 Q839954 Q4989906 Q1107656 Q6017969 " +
  "Q43501 Q23397 Q34038 Q8502 Q39614 Q57821 Q12518 Q163687 Q44613 Q676050 Q46169 Q40080 Q153562 Q24354 Q160742 Q1081138 Q35509 " +
  "Q35666 Q45776 Q12284 Q1785071 Q811979 Q2087181 Q3947 Q1030034 Q10387684 Q15243209 Q2319498 Q1497364 Q11303 Q483453 Q16748868").split(" "));
cache.top ??= {};
cache.geo ??= {};
const pendingGeo = catalog.filter((x) => out[x.id]?.lat && !(cache.top[x.id]?.length) && !cache.done[`geo2-${x.id}`]);
for (const c of pendingGeo) {
  const o = out[c.id];
  const radius = c.tags.includes("city") ? 5000 : 10000;
  const q = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", generator: "geosearch", ggscoord: `${o.lat}|${o.lon}`,
    ggsradius: String(radius), ggslimit: "100", prop: "pageprops|info", ppprop: "wikibase_item",
  });
  const d = await get("https://en.wikipedia.org/w/api.php?" + q);
  // Long articles only (≥ 7 kB): a cheap first filter so we look up far fewer Wikidata entities.
  cache.geo[c.id] = (d.query?.pages ?? []).filter((p) => (p.length ?? 0) >= 7000).map((p) => p.pageprops?.wikibase_item).filter((x) => x && x !== o.qid);
  cache.done[`geo2-${c.id}`] = true;
  save();
  console.log("geo", c.id, cache.geo[c.id].length);
  await sleep(700);
}
cache.cand ??= {};
const needQ = [...new Set(Object.values(cache.geo).flat())].filter((q) => !cache.cand[q]);
for (const group of chunks(needQ, 50)) {
  const d = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|sitelinks&ids=${group.join("|")}`);
  for (const q of group) {
    const e = d.entities?.[q];
    const types = (e?.claims?.P31 ?? []).map((x) => x.mainsnak?.datavalue?.value?.id).filter(Boolean);
    cache.cand[q] = {
      types,
      sl: Object.keys(e?.sitelinks ?? {}).filter((k) => k.endsWith("wiki") && k !== "commonswiki" && k !== "specieswiki").length,
      gone: !!(e?.claims?.P576 || e?.claims?.P3999),
    };
  }
  save();
  console.log("entities", Object.keys(cache.cand).length);
  await sleep(700);
}
for (const c of catalog) {
  if (cache.top[c.id]?.length || !cache.geo[c.id]) continue;
  cache.top[c.id] = cache.geo[c.id]
    .map((qid) => ({ qid, ...cache.cand[qid] }))
    .filter((x) => x.sl >= 10 && !x.gone && x.types?.some((t) => TYPES.has(t)))
    .sort((a, b) => b.sl - a.sl)
    .slice(0, 8)
    .map((x) => ({ qid: x.qid, sl: x.sl, type: x.types.find((t) => TYPES.has(t)) }));
}
save();
// 5. Labels, coordinates and Wikipedia links for those places (batched entity lookups)
cache.ent ??= {};
const allQ = [...new Set(Object.values(cache.top).flat().map((x) => x.qid))].filter((q) => !cache.ent[q]);
for (const [gi, group] of chunks(allQ, 50).entries()) await step(`ent-${allQ.length}-${gi}`, async () => {
  const d = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|claims|sitelinks&languages=sv|en&sitefilter=enwiki|svwiki&ids=${group.join("|")}`);
  for (const q of group) {
    const e = d.entities[q];
    const coord = e?.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
    const site = (k) => e?.sitelinks?.[k]?.title;
    cache.ent[q] = {
      label: { en: e?.labels?.en?.value ?? null, sv: e?.labels?.sv?.value ?? null },
      lat: coord?.latitude ?? null, lon: coord?.longitude ?? null,
      wiki: {
        en: site("enwiki") ? `https://en.wikipedia.org/wiki/${encodeURIComponent(site("enwiki").replace(/ /g, "_"))}` : null,
        sv: site("svwiki") ? `https://sv.wikipedia.org/wiki/${encodeURIComponent(site("svwiki").replace(/ /g, "_"))}` : null,
      },
    };
  }
  await sleep(600);
});
for (const c of catalog.filter((x) => out[x.id])) {
  out[c.id].attractions = (cache.top[c.id] ?? [])
    .map((x) => ({ ...x, ...cache.ent[x.qid] }))
    .filter((x) => x.label?.en)
    .map(({ sl, ...x }) => ({ ...x, label: { en: x.label.en, sv: x.label.sv ?? x.label.en } }));
}
save();

const file = path.join(ROOT, "src/features/destinations/generated.json");
fs.writeFileSync(file, JSON.stringify({ generatedAt: new Date().toISOString().slice(0, 10), sources: ["Wikipedia (CC BY-SA 4.0)", "Wikidata (CC0)"], destinations: out }, null, 1));
const missing = catalog.filter((c) => !out[c.id]?.lat).map((c) => c.id);
console.log(`wrote ${Object.keys(out).length} destinations; missing coords: ${missing.join(", ") || "none"}`);
