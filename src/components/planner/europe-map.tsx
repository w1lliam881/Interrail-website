"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/i18n/provider";
import { countryNames, destinations } from "@/features/destinations/data";
import { project } from "@/features/geo/projection";
import { effectiveCountries, inSelection, type GeoSelection } from "@/features/geo/regions";
import { cn } from "@/lib/utils";

type CountryShape = { cc: string; name: string; selectable: boolean; d: string; label: [number, number] };
type MapData = { viewBox: [number, number, number, number]; countries: CountryShape[] };

let cache: Promise<MapData> | null = null;
const load = () => (cache ??= fetch("/data/europe-countries.json").then((r) => r.json() as Promise<MapData>));

/** Label anchors: the mean of our destinations in a country (reliably inside it), else the shape centroid. */
const anchors = (() => {
  const acc: Record<string, [number, number, number]> = {};
  for (const d of destinations) {
    const [x, y] = project(d.lon, d.lat);
    const a = (acc[d.cc] ??= [0, 0, 0]);
    a[0] += x; a[1] += y; a[2]++;
  }
  return Object.fromEntries(Object.entries(acc).map(([cc, [x, y, n]]) => [cc, [x / n, y / n] as [number, number]]));
})();

const countsAll: Record<string, number> = {};
for (const d of destinations) countsAll[d.cc] = (countsAll[d.cc] ?? 0) + 1;

const graticule = (() => {
  const lines: string[] = [];
  for (let lon = -30; lon <= 60; lon += 10) {
    const pts: string[] = [];
    for (let lat = 30; lat <= 75; lat += 2.5) { const [x, y] = project(lon, lat); pts.push(`${x.toFixed(1)},${y.toFixed(1)}`); }
    lines.push("M" + pts.join("L"));
  }
  for (let lat = 30; lat <= 75; lat += 10) {
    const pts: string[] = [];
    for (let lon = -30; lon <= 60; lon += 2.5) { const [x, y] = project(lon, lat); pts.push(`${x.toFixed(1)},${y.toFixed(1)}`); }
    lines.push("M" + pts.join("L"));
  }
  return lines.join("");
})();

/**
 * The "Where do you want to go?" map: Natural Earth borders, pre-projected, drawn as SVG. Countries are
 * focusable checkboxes (click, tap, Enter/Space). It selects countries – it is not the railway map.
 */
export function EuropeMap({ selection, onToggle, focusCc }: { selection: GeoSelection; onToggle: (cc: string) => void; focusCc?: string | null }) {
  const { t, locale } = useI18n();
  const [data, setData] = useState<MapData | null>(null);
  const [failed, setFailed] = useState(false);
  const [hover, setHover] = useState<{ cc: string; x: number; y: number } | null>(null);
  const [pulse, setPulse] = useState<{ cc: string; k: number } | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => { load().then(setData).catch(() => setFailed(true)); }, []);

  const selected = useMemo(() => new Set(effectiveCountries(selection)), [selection]);
  const dots = useMemo(
    () => (selected.size ? destinations.filter((d) => inSelection(d, selection)).map((d) => ({ id: d.id, p: project(d.lon, d.lat) })) : []),
    [selection, selected],
  );
  // Labels for selected countries, biggest first; skip one that would collide with a label already placed.
  const labels = useMemo(() => {
    const placed: { cc: string; x: number; y: number; w: number }[] = [];
    const order = [...selected].filter((cc) => anchors[cc]).sort((a, b) => (countsAll[b] ?? 0) - (countsAll[a] ?? 0));
    for (const cc of order) {
      const name = countryNames[cc]?.[locale] ?? cc;
      const w = name.length * 6.4;
      const [x, y] = anchors[cc];
      if (placed.some((p) => Math.abs(p.x - x) < (p.w + w) / 2 + 4 && Math.abs(p.y - y) < 15)) continue;
      placed.push({ cc, x, y, w });
    }
    return placed;
  }, [selected, locale]);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const d of destinations) c[d.cc] = (c[d.cc] ?? 0) + 1;
    return c;
  }, []);

  const toggle = (cc: string) => {
    if (!selected.has(cc)) setPulse({ cc, k: Date.now() });
    onToggle(cc);
  };

  if (failed) return <p className="rounded-md border border-line p-6 text-ink">{t.where.mapFailed}</p>;
  const vb = data?.viewBox ?? [-332, -348, 658, 667];

  return (
    <div ref={wrap} className="relative">
      <svg viewBox={vb.join(" ")} preserveAspectRatio="xMidYMid meet" className="mx-auto block h-auto max-h-[calc(100svh-11rem)] w-full select-none" role="group" aria-label={t.where.mapLabel} aria-busy={!data}>
        <defs>
          <radialGradient id="sea" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="var(--map-sea-a)" />
            <stop offset="100%" stopColor="var(--map-sea-b)" />
          </radialGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <rect x={vb[0]} y={vb[1]} width={vb[2]} height={vb[3]} fill="url(#sea)" />
        <path d={graticule} fill="none" stroke="var(--color-earth)" strokeOpacity={0.1} strokeWidth={0.6} />
        {!data && <text x={0} y={0} textAnchor="middle" className="fill-[var(--color-muted)] text-[14px]">{t.where.loading}</text>}
        {data?.countries.filter((c) => !c.selectable).map((c) => (
          <path key={c.cc + c.name} d={c.d} fill="var(--map-land-off)" stroke="var(--map-border)" strokeWidth={0.6} aria-hidden />
        ))}
        {data?.countries.filter((c) => c.selectable).map((c) => {
          const on = selected.has(c.cc);
          const focus = focusCc === c.cc;
          return (
            <path
              key={c.cc}
              d={c.d}
              role="checkbox"
              aria-checked={on}
              aria-label={`${countryNames[c.cc]?.[locale] ?? c.name} – ${t.where.places(counts[c.cc] ?? 0)}`}
              tabIndex={0}
              onClick={() => toggle(c.cc)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(c.cc); } }}
              onPointerMove={(e) => {
                const r = wrap.current?.getBoundingClientRect();
                if (r && e.pointerType === "mouse") setHover({ cc: c.cc, x: e.clientX - r.left, y: e.clientY - r.top });
              }}
              onPointerLeave={() => setHover(null)}
              filter={on ? "url(#glow)" : undefined}
              className={cn(
                "cursor-pointer outline-none transition-[fill,stroke] duration-300 ease-out focus-visible:stroke-[var(--color-leaf)] focus-visible:[stroke-width:2.4]",
                on ? "fill-[var(--map-land-on)] stroke-[var(--color-ivory)] hover:fill-[var(--color-forest-dark)]" : "fill-[var(--map-land)] stroke-[var(--map-border)] hover:fill-[var(--map-land-hover)]",
                focus && !on && "fill-[var(--map-land-hover)]",
              )}
              strokeWidth={on ? 0.9 : 0.6}
            />
          );
        })}
        {/* Our places inside the selection – real data, so the map shows what the planner will work with. */}
        {dots.map((d) => <circle key={d.id} cx={d.p[0]} cy={d.p[1]} r={1.7} className="pointer-events-none fill-[var(--color-clay)]" opacity={0.85} />)}
        {pulse && anchors[pulse.cc] && (
          <circle key={pulse.k} cx={anchors[pulse.cc][0]} cy={anchors[pulse.cc][1]} r={6} className="otr-pulse pointer-events-none fill-none stroke-[var(--color-leaf)]" strokeWidth={1.2} />
        )}
        {labels.map(({ cc, x, y }) => (
          <text
            key={cc}
            x={x}
            y={y - 6}
            textAnchor="middle"
            className="pointer-events-none fill-[var(--color-ivory)] font-serif text-[13px] [paint-order:stroke] [stroke-linejoin:round]"
            stroke="var(--color-deep)"
            strokeWidth={3}
            strokeOpacity={0.55}
          >
            {countryNames[cc]?.[locale]}
          </text>
        ))}
      </svg>
      {hover && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+12px)] whitespace-nowrap rounded-md border border-line bg-paper/95 px-3 py-1.5 text-sm shadow-lift" style={{ left: hover.x, top: hover.y }}>
          <span className="font-serif text-night">{countryNames[hover.cc]?.[locale]}</span>
          <span className="ml-2 font-mono text-[11px] text-muted">{t.where.places(counts[hover.cc] ?? 0)}</span>
        </div>
      )}
    </div>
  );
}
