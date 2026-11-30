"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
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
    () => [originId, ...s.stops.map((x) => x.destinationId)].map((id, i) => {
      const d = destinationById[id];
      return { lat: d.lat, lon: d.lon, label: d.name[locale], sub: i === 0 ? undefined : t.story.nights(s.stops[i - 1].nights) };
    }),
    [originId, s, locale, t],
  );
  const legs = useMemo(() => s.metrics.legs.map((l) => ({ label: l.status === "estimated" ? "?" : hours(l.minutes[0], l.minutes[1]).replace("≈ ", ""), night: l.night, rough: l.status === "estimated" })), [s, hours]);
  return <TripMap locale={locale} points={pts} legs={legs} legGeometry={s.metrics.legs.map((l) => ({ coords: l.geometry, kind: l.status }))} ariaLabel={t.planner.s2Title} approxLabel={t.story.approx} className="h-full w-full" />;
}

export function SuggestionCard({ s, originId, selected, onSelect, onChoose }: { s: Suggestion; originId: string; selected: boolean; onSelect: () => void; onChoose: () => void }) {
  const { t, locale } = useI18n();
  const reasons = useReasons();
  const rail = useRailTime();
  const first = destinationById[s.stops[Math.floor(s.stops.length / 2)]?.destinationId];
  return (
    <article className={cn("overflow-hidden rounded-md border transition-colors", selected ? "border-night bg-paper shadow-lift" : "border-line hover:border-night/40")}>
      <button onClick={onSelect} className="block w-full text-left" aria-pressed={selected}>
        <div className="flex gap-4 p-4">
          {first && <Photo id={first.id} alt="" className="size-20 shrink-0 [&>div]:rounded-sm" sizes="80px" />}
          <div className="min-w-0">
            <p className="text-sm text-signal">{t.planner.kinds[s.kind]}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink">
              {[originId, ...s.stops.map((x) => x.destinationId)].map((id) => destinationById[id]?.name[locale]).join(" → ")}
            </p>
            <p className="mt-1 text-xs text-muted">
              {t.planner.rows.nights}: {s.facts.nights} · {t.planner.rows.rail}: {rail(s)}
            </p>
          </div>
        </div>
      </button>
      {selected && (
        <div className="border-t border-line px-4 pb-4 pt-3">
          <p className="text-sm font-medium text-night">{t.planner.why}</p>
          <ul className="mt-2 space-y-1 text-sm text-ink/80">
            {reasons(s).map((r) => <li key={r}>— {r}</li>)}
          </ul>
          {s.metrics.longDays > 0 && <p className="mt-2 text-sm text-signal">{t.engine.longDays(s.metrics.longDays)}</p>}
          <Button variant="signal" className="mt-4" onClick={onChoose}>{t.planner.choose}</Button>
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
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[28rem] text-sm">
        <caption className="sr-only">{t.planner.compare}</caption>
        <thead>
          <tr className="border-b border-line text-left">
            <th className="py-2 pr-3 font-normal text-muted" scope="col"><span className="sr-only">—</span></th>
            {list.map((s) => <th key={s.id} scope="col" className="py-2 pr-3 font-medium text-night">{t.planner.kinds[s.kind]}</th>)}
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
