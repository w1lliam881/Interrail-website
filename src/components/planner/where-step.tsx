"use client";

import Link from "next/link";
import { useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { countryNames, destinations } from "@/features/destinations/data";
import { countryInfo } from "@/features/geo/countries";
import { effectiveCountries, inSelection, regionById, toggleCountry, toggleRegion, travelRegions, type GeoSelection } from "@/features/geo/regions";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { EuropeMap } from "./europe-map";

/** Step 1 – the signature map: choose countries and whole regions, see what that opens up. */
export function WhereStep({ selection, onChange, focusCc, setFocusCc, onNext, onSkip, onSuggestNow }: {
  selection: GeoSelection;
  onChange: (s: GeoSelection) => void;
  focusCc: string | null;
  setFocusCc: (cc: string | null) => void;
  onNext: () => void;
  onSkip: () => void;
  onSuggestNow: () => void;
}) {
  const { t, locale } = useI18n();
  const w = t.where;
  const reduce = useReducedMotion();
  const eff = useMemo(() => effectiveCountries(selection), [selection]);
  const places = useMemo(() => destinations.filter((d) => eff.length && inSelection(d, selection)), [selection, eff]);
  const allCcs = useMemo(() => Object.keys(countryInfo).sort((a, b) => countryNames[a][locale].localeCompare(countryNames[b][locale], locale)), [locale]);
  const none = !selection.countries.length && !selection.regions.length;

  const toggle = (cc: string) => {
    const on = eff.includes(cc);
    onChange(toggleCountry(selection, cc));
    setFocusCc(on ? null : cc);
  };
  const focus = focusCc && eff.includes(focusCc) ? focusCc : null;
  const focusPlaces = focus ? destinations.filter((d) => d.cc === focus && inSelection(d, selection)).sort((a, b) => (b.population ?? 0) - (a.population ?? 0)) : [];

  return (
    <div className="mx-auto max-w-[96rem] px-4 pb-16 pt-6 sm:px-8 lg:pt-10">
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Map – the centrepiece */}
        <div className="lg:col-span-7 xl:col-span-8">
          <div className="lg:hidden">
            <Heading />
          </div>
          <div className="relative mt-6 overflow-hidden rounded-lg border border-line bg-[#0a1b27] shadow-[0_30px_80px_-40px_rgba(0,0,0,0.8)] lg:mt-0">
            <EuropeMap selection={selection} onToggle={toggle} focusCc={focus} />
            <p className="pointer-events-none absolute bottom-3 left-4 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8fa3b1]/70">{w.source}</p>
            {eff.length > 0 && (
              <p className="pointer-events-none absolute right-4 top-4 rounded-full bg-deep/80 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-sand backdrop-blur">
                {w.count(places.length, eff.length)}
              </p>
            )}
          </div>
          {/* Accessible, touch-friendly list – also the easy way to reach small countries */}
          <details className="group mt-4">
            <summary className="cursor-pointer list-none text-sm text-muted hover:text-night">
              <span className="underline decoration-line underline-offset-4 group-open:decoration-signal">{w.list}</span>
            </summary>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {allCcs.map((cc) => {
                const on = eff.includes(cc);
                return (
                  <li key={cc}>
                    <button type="button" aria-pressed={on} onClick={() => toggle(cc)} className={cn("inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors", on ? "border-rail bg-rail text-white" : "border-line text-ink hover:border-sand")}>
                      {on && <Check className="size-3" aria-hidden />}{countryNames[cc][locale]}
                    </button>
                  </li>
                );
              })}
            </ul>
          </details>
        </div>

        {/* Panel */}
        <aside className="lg:col-span-5 xl:col-span-4">
          <div className="lg:sticky lg:top-32">
            <div className="hidden lg:block"><Heading /></div>

            <section className="mt-8" aria-labelledby="regions-h">
              <h2 id="regions-h" className="font-mono text-[11px] uppercase tracking-[0.18em] text-sand">{w.regions}</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {travelRegions.map((r) => {
                  const on = selection.regions.includes(r.id);
                  return (
                    <li key={r.id}>
                      <button type="button" aria-pressed={on} title={r.blurb[locale]} onClick={() => { onChange(toggleRegion(selection, r.id)); setFocusCc(null); }}
                        className={cn("rounded-full border px-3.5 py-1.5 text-sm transition-all", on ? "border-rail bg-rail text-white shadow-[0_0_0_3px_rgba(196,69,45,0.25)]" : "border-line text-ink hover:border-sand hover:text-night")}>
                        {r.name[locale]}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="mt-8 border-t border-line pt-6" aria-labelledby="sel-h" aria-live="polite">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="sel-h" className="font-serif text-2xl text-night">{w.selected}</h2>
                {!none && <button type="button" onClick={() => { onChange({ countries: [], regions: [] }); setFocusCc(null); }} className="text-sm text-muted underline decoration-line underline-offset-4 hover:text-night">{w.clear}</button>}
              </div>
              {none ? (
                <p className="mt-3 text-ink/75">{w.empty}</p>
              ) : (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  <AnimatePresence initial={false}>
                    {selection.regions.map((id) => (
                      <motion.li key={"r" + id} layout={!reduce} initial={reduce ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-sand/60 bg-paper py-1 pl-3 pr-1 text-sm text-night">
                          {regionById[id].name[locale]}
                          <span className="text-xs text-muted">· {regionById[id].countries.map((c) => countryNames[c][locale]).join(", ")}</span>
                          <button type="button" onClick={() => onChange(toggleRegion(selection, id))} aria-label={w.remove(regionById[id].name[locale])} className="grid size-6 place-items-center rounded-full hover:bg-surface"><X className="size-3.5" aria-hidden /></button>
                        </span>
                      </motion.li>
                    ))}
                    {selection.countries.map((cc) => (
                      <motion.li key={"c" + cc} layout={!reduce} initial={reduce ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
                        <span className="inline-flex items-center gap-1 rounded-full bg-rail py-1 pl-3 pr-1 text-sm text-white">
                          <button type="button" onClick={() => setFocusCc(cc)} className="hover:underline">{countryNames[cc][locale]}</button>
                          <button type="button" onClick={() => toggle(cc)} aria-label={w.remove(countryNames[cc][locale])} className="grid size-6 place-items-center rounded-full hover:bg-white/15"><X className="size-3.5" aria-hidden /></button>
                        </span>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </section>

            <AnimatePresence mode="wait">
              {focus && (
                <motion.section key={focus} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="mt-6 overflow-hidden rounded-md border border-line bg-paper" aria-label={countryNames[focus][locale]}>
                  <div className="relative">
                    <Photo id={countryInfo[focus].photo} alt="" className="[&>div]:aspect-[16/8]" sizes="420px" />
                    <div className="absolute inset-0 bg-gradient-to-t from-paper via-paper/10 to-transparent" aria-hidden />
                    <p className="absolute bottom-3 left-4 font-serif text-3xl text-night">{countryNames[focus][locale]}</p>
                  </div>
                  <div className="px-4 pb-4">
                    <p className="text-sm text-ink/85">{countryInfo[focus][locale]}</p>
                    <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{w.places(focusPlaces.length)}</p>
                    <p className="mt-1 text-sm text-ink/80">{focusPlaces.slice(0, 7).map((d) => d.name[locale]).join(" · ")}{focusPlaces.length > 7 ? " …" : ""}</p>
                  </div>
                </motion.section>
              )}
            </AnimatePresence>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={onNext} className="inline-flex items-center gap-2 rounded-full bg-rail px-6 py-3.5 font-medium text-white hover:bg-[#a93a25]">
                {none ? w.nextAll : w.next} <ArrowRight className="size-4" aria-hidden />
              </button>
              <button type="button" onClick={onSuggestNow} className="text-sm text-night underline decoration-line underline-offset-4 hover:decoration-signal">{w.suggestNow}</button>
            </div>
            <p className="mt-5 text-sm text-muted">
              {w.or} <Link href="/app/journeys" className="text-night underline decoration-line underline-offset-4 hover:decoration-signal">{w.journeys}</Link>
              {" · "}<button type="button" onClick={onSkip} className="text-night underline decoration-line underline-offset-4 hover:decoration-signal">{w.manual}</button>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );

  function Heading() {
    return (
      <>
        <h1 className="font-serif text-5xl leading-[1.02] text-night md:text-6xl">{w.title}</h1>
        <p className="mt-3 max-w-md text-ink/80">{w.body}</p>
      </>
    );
  }
}
