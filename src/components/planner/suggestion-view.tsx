"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { useI18n } from "@/i18n/provider";
import { countryNames, destinationById } from "@/features/destinations/data";
import { regionById } from "@/features/geo/regions";
import { TriangleAlert } from "lucide-react";
import type { Suggestion } from "@/features/route/candidates";
import { Photo } from "@/components/ui/photo";
import { Button } from "@/components/ui/button";
import { useHours } from "@/components/trips/route-insights";
import { cn } from "@/lib/utils";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false });

export function useReasons() {
  const { t, locale } = useI18n();
  const r = t.planner.reasons;
  return (s: Suggestion) => {
    const f = s.facts;
    const out = [r.interests(f.interestMatches, f.places)];
    out.push(f.directionChanges === 0 ? r.coherent : r.changes(f.directionChanges));
    out.push(r.pace(f.avgNights.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB")));
    if (f.mustIncluded) out.push(r.must(f.mustIncluded));
    if (f.coverage && f.coverage[1] > 1) out.push(t.planner.coverage(f.coverage[0], f.coverage[1]));
    if (s.kind === "scenic" && f.scenicStops) out.push(t.planner.scenicShare(f.scenicStops, f.places));
    out.push(f.legsWithRailData === f.legsTotal ? r.allData : r.data(f.legsWithRailData, f.legsTotal));
    out.push(r.km(f.straightKm.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB")));
    return out;
  };
}

/** Railway time is only summed over legs that have (indicative) network data; the rest are counted, not guessed. */
export function useRailTime() {
  const { t } = useI18n();
  const hours = useHours();
  return (s: Suggestion) => {
    const known = s.metrics.legs.filter((l) => l.status !== "estimated");
    const unknown = s.metrics.legs.length - known.length;
    if (!known.length) return t.planner.noData;
    const lo = known.reduce((a, l) => a + l.minutes[0], 0), hi = known.reduce((a, l) => a + l.minutes[1], 0);
    return unknown ? t.planner.railPartial(hours(lo, hi), unknown) : hours(lo, hi);
  };
}

export function SuggestionMap({ originId, s }: { originId: string; s: Suggestion }) {
  const { t, locale } = useI18n();
  const hours = useHours();
  const pts = useMemo(
    () => [originId, ...s.stops.map((x) => x.destinationId), ...(s.facts.roundTrip ? [originId] : [])].map((id, i) => {
      const d = destinationById[id];
      const ghost = s.facts.roundTrip && i === s.stops.length + 1;
      return { lat: d.lat, lon: d.lon, label: d.name[locale], sub: i === 0 || ghost ? undefined : t.story.nights(s.stops[i - 1].nights), ghost };
    }),
    [originId, s, locale, t],
  );
  const legs = useMemo(() => s.metrics.legs.map((l) => ({ label: l.status === "estimated" ? "?" : hours(l.minutes[0], l.minutes[1]).replace("≈ ", ""), night: l.night, rough: l.status === "estimated" })), [s, hours]);
  return <TripMap locale={locale} points={pts} legs={legs} legGeometry={s.metrics.legs.map((l) => ({ coords: l.geometry, kind: l.status }))} ariaLabel={t.planner.s2Title} legend={t.mapUi.legend} fitLabel={t.mapUi.fit} messages={t.mapUi} className="h-full w-full" />;
}

export function SuggestionCard({ s, originId, selected, onSelect, onChoose, title }: { s: Suggestion; originId: string; selected: boolean; onSelect: () => void; onChoose: () => void; title?: string }) {
  const { t, locale } = useI18n();
  const p = t.planner;
  const reasons = useReasons();
  const rail = useRailTime();
  const f = s.facts;
  const lead = [...s.stops].map((x) => destinationById[x.destinationId]).sort((a, b) => (b?.population ?? 0) - (a?.population ?? 0))[0];
  const ccs = [...new Set(s.stops.map((x) => destinationById[x.destinationId]?.cc))].filter(Boolean) as string[];
  const estimated = f.legsTotal - f.legsWithRailData;
  const limits = [
    f.travelDays > f.passDays ? p.overPass(f.travelDays, f.passDays) : null,
    f.passTooShort ? p.passValidityShort : null,
    f.missingCountries?.length ? p.missing(f.missingCountries.map((c) => countryNames[c]?.[locale] ?? c).join(", ")) : null,
    f.outside ? p.outside(f.outside) : null,
    estimated ? p.estimatedLegs(estimated) : null,
    s.metrics.longDays > 0 ? t.engine.longDays(s.metrics.longDays) : null,
  ].filter(Boolean) as string[];
  return (
    <article className={cn("overflow-hidden rounded-md border transition-colors", selected ? "border-forest bg-paper ring-1 ring-forest" : "border-line bg-bg hover:border-forest/50")}>
      <button onClick={onSelect} className="block w-full text-left" aria-pressed={selected}>
        <div className="flex gap-4 p-4">
          {lead && <Photo id={lead.id} alt="" className="size-24 shrink-0 [&>div]:rounded-sm" sizes="96px" />}
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal">{title ?? p.kinds[s.kind]}</p>
            <p className="mt-0.5 text-xs text-muted">{s.regionId ? p.kindHints.region : p.kindHints[s.kind]}</p>
            <p className="mt-2 text-sm leading-relaxed text-ink">
              {[originId, ...s.stops.map((x) => x.destinationId), ...(f.roundTrip ? [originId] : [])].map((id, k, all) => (
                <span key={id + k}>{k > 0 && <span className="text-muted"> → </span>}<span className={k === 0 || (f.roundTrip && k === all.length - 1) ? "text-muted" : ""}>{destinationById[id]?.name[locale]}</span></span>
              ))}
            </p>
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
              <span>{ccs.map((c) => countryNames[c]?.[locale]).join(" · ")}</span>
              <span>{f.places} {p.rows.places.toLowerCase()}</span>
              <span>{f.nights} {p.rows.nights.toLowerCase()}</span>
              <span>{rail(s)}</span>
              <span className={f.travelDays > f.passDays ? "text-signal" : ""}>{f.passDays === Infinity ? p.travelDaysOnly(f.travelDays) : p.travelDaysPass(f.travelDays, f.passDays)}</span>
            </p>
            <p className="mt-1 text-xs text-muted">{f.roundTrip ? p.inclReturn : p.oneWay}</p>
          </div>
        </div>
      </button>
      {selected && (
        <div className="border-t border-line px-4 pb-4 pt-3">
          <p className="text-sm font-medium text-night">{p.why}</p>
          <ul className="mt-2 space-y-1 text-sm text-ink">
            {reasons(s).map((r) => <li key={r}>— {r}</li>)}
          </ul>
          {limits.length > 0 && (
            <>
              <p className="mt-4 text-sm font-medium text-night">{p.limitations}</p>
              <ul className="mt-2 space-y-1 text-sm text-signal">{limits.map((l) => <li key={l} className="flex gap-2"><TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />{l}</li>)}</ul>
            </>
          )}
          <Button variant="signal" className="mt-4" onClick={onChoose}>{p.choose}</Button>
        </div>
      )}
    </article>
  );
}

export function CompareTable({ list }: { list: Suggestion[] }) {
  const { t, locale } = useI18n();
  const rail = useRailTime();
  const nf = (n: number) => n.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB");
  const rows: [string, (s: Suggestion) => string][] = [
    [t.planner.rows.places, (s) => nf(s.facts.places)],
    [t.planner.rows.countries, (s) => nf(s.facts.countries)],
    [t.planner.rows.nights, (s) => nf(s.facts.nights)],
    [t.planner.rows.straight, (s) => `${nf(s.facts.straightKm)} km`],
    [t.planner.rows.rail, rail],
    [t.planner.rows.interests, (s) => `${s.facts.interestMatches}/${s.facts.places}`],
    [t.planner.rows.scenic, (s) => `${s.facts.scenicStops ?? 0}/${s.facts.places}`],
    [t.planner.rows.noRail, (s) => nf(s.facts.legsTotal - s.facts.legsWithRailData)],
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[28rem] text-sm">
        <caption className="sr-only">{t.planner.compare}</caption>
        <thead>
          <tr className="border-b border-line text-left">
            <th className="py-2 pr-3 font-normal text-muted" scope="col"><span className="sr-only">—</span></th>
            {list.map((s) => <th key={s.id} scope="col" className="py-2 pr-3 font-medium text-night">{s.regionId ? regionById[s.regionId].name[locale] : t.planner.kinds[s.kind]}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, fn]) => (
            <tr key={label} className="border-b border-line/70">
              <th scope="row" className="py-2 pr-3 text-left font-normal text-muted">{label}</th>
              {list.map((s) => <td key={s.id} className="py-2 pr-3 tabular-nums text-ink">{fn(s)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted">{t.engine.legend}</p>
    </div>
  );
}
