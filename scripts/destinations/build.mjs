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
for (const [gi, group] of chunks(catalog, 20).entries()) await step(`en-${gi}`, async () => {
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
const sv = catalog.filter((c) => out[c.id]?.svTitle);
for (const [gi, group] of chunks(sv, 20).entries()) await step(`sv-${gi}`, async () => {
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
const withQ = catalog.filter((c) => out[c.id]?.qid);
for (const [gi, group] of chunks(withQ, 50).entries()) await step(`wd-${gi}`, async () => {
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
// 4. Wikidata SPARQL: notable places within a radius of each destination (geo index – fast), excluding
//    demolished/closed ones, ranked by the number of Wikipedia articles about them.
const TYPES = "wd:Q33506 wd:Q207694 wd:Q570116 wd:Q23413 wd:Q2977 wd:Q16560 wd:Q22698 wd:Q174782 wd:Q12280 wd:Q16970 wd:Q839954 wd:Q4989906 wd:Q1107656 wd:Q6017969 wd:Q43501 wd:Q23397 wd:Q34038 wd:Q8502 wd:Q39614";
cache.top ??= {};
// SKIP_AROUND=1 finishes the build with the places fetched so far (re-run later to fill in the rest).
const pendingAround = process.env.SKIP_AROUND ? [] : catalog.filter((x) => out[x.id]?.lat && !cache.done[`around-${x.id}`]);
async function aroundGroup(group) {
  const blocks = group.map((c) => {
    const o = out[c.id];
    const radius = c.tags.includes("city") ? 4 : 10;
    return `{ SERVICE wikibase:around { ?item wdt:P625 ?loc . bd:serviceParam wikibase:center "Point(${o.lon} ${o.lat})"^^geo:wktLiteral ; wikibase:radius "${radius}" . } BIND("${c.id}" AS ?dest) }`;
  });
  const sparql = `SELECT ?dest ?item ?type ?sl WHERE {
    ${blocks.join(" UNION ")}
    ?item wdt:P31 ?type ; wikibase:sitelinks ?sl . VALUES ?type { ${TYPES} }
    FILTER(?sl >= 12) FILTER NOT EXISTS { ?item wdt:P576 [] } FILTER NOT EXISTS { ?item wdt:P3999 [] }
  }`;
  const d = await get("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(sparql));
  const by = {};
  for (const b of d.results.bindings) {
    const qid = b.item.value.split("/").pop();
    const dest = b.dest.value;
    if (qid === out[dest].qid) continue;
    (by[dest] ??= new Map()).set(qid, { qid, sl: Number(b.sl.value), type: b.type.value.split("/").pop() });
  }
  for (const c of group) {
    cache.top[c.id] = [...(by[c.id]?.values() ?? [])].sort((a, b) => b.sl - a.sl).slice(0, 8);
    cache.done[`around-${c.id}`] = true;
  }
  save();
  await sleep(1500);
}
for (const group of chunks(pendingAround, 3)) {
  try {
    await aroundGroup(group);
  } catch {
    for (const c of group) {
      try {
        await aroundGroup([c]); // smaller query if the combined one times out
      } catch {
        console.log("  no notable places fetched for", c.id, "(left empty – shown as missing)");
        cache.top[c.id] = [];
        cache.done[`around-${c.id}`] = true;
        save();
      }
    }
  }
  console.log("done around", group.map((c) => c.id).join(","));
}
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
