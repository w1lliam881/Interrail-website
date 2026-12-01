"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, MapPin, Minus, Plus, SlidersHorizontal } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinations, type Tag } from "@/features/destinations/data";
import { photos } from "@/features/destinations/photos";
import { demo, useDemo } from "@/features/demo/store";
import { cn } from "@/lib/utils";
import { homeCopy } from "./copy";

const INTERESTS: Tag[] = ["mountains", "coast", "culture", "food", "nature", "scenic", "city", "nightlife"];
const DAYS = [5, 7, 10, 14, 21, 30];

/** The trip-starting form in the Home hero. "Start planning" opens the trip builder pre-filled. */
export function HeroPlanner() {
  const c = useCopy(homeCopy);
  const f = c.form;
  const { locale } = useI18n();
  const router = useRouter();
  const profileInterests = useDemo((s) => s.profile.interests);
  const [q, setQ] = useState("");
  const [dest, setDest] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [days, setDays] = useState(10);
  const [travellers, setTravellers] = useState(2);
  const [budget, setBudget] = useState(locale === "sv" ? 12000 : 1100);
  const [interests, setInterests] = useState<Tag[] | null>(null);
  const [style, setStyle] = useState<"slow" | "balanced" | "fast">("balanced");
  const [more, setMore] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const picked = interests ?? profileInterests;
  const currency = locale === "sv" ? "SEK" : "EUR";

  const needle = q.trim().toLocaleLowerCase(locale);
  const matches = useMemo(() => {
    if (!needle) return destinations.filter((d) => photos[d.id]).slice(0, 0);
    return destinations
      .filter((d) => [d.name.sv, d.name.en, d.country.sv, d.country.en].some((x) => x.toLocaleLowerCase(locale).startsWith(needle) || x.toLocaleLowerCase(locale).includes(` ${needle}`)))
      .slice(0, 6);
  }, [needle, locale]);

  const toggle = (t: Tag) => setInterests((cur) => {
    const base = cur ?? profileInterests;
    return base.includes(t) ? base.filter((x) => x !== t) : [...base, t];
  });

  const start = () => {
    const draft = { destinationId: dest ?? undefined, days, budget, currency, travellers, interests: picked, style };
    demo.setPlanDraft(draft);
    const p = new URLSearchParams({ days: String(days), travellers: String(travellers), budget: String(budget), currency, style, interests: picked.join(",") });
    if (dest) p.set("destination", dest);
    router.push(`/plan?${p}`);
  };

  const fieldLabel = "meta text-muted";
  const stepBtn = "grid size-8 place-items-center rounded-full border border-line text-night hover:border-night disabled:opacity-30";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start();
      }}
      className="w-full rounded-2xl bg-paper/95 p-3 text-ink shadow-lift backdrop-blur-md sm:p-4"
    >
      <div className="grid gap-3 md:grid-cols-[1.6fr_1fr_1fr_auto] md:items-stretch md:gap-0 md:divide-x md:divide-line">
        {/* Destination */}
        <div className="relative px-2 md:px-4">
          <label htmlFor="hero-dest" className={fieldLabel}>{f.destination}</label>
          <div className="mt-1 flex items-center gap-2">
            <MapPin className="size-4 shrink-0 text-signal" aria-hidden />
            <input
              id="hero-dest"
              ref={inputRef}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setDest(null);
                setListOpen(true);
              }}
              onFocus={() => setListOpen(true)}
              onBlur={() => setTimeout(() => setListOpen(false), 150)}
              placeholder={f.destinationPh}
              autoComplete="off"
              role="combobox"
              aria-expanded={listOpen}
              aria-controls="hero-dest-list"
              className="w-full bg-transparent py-1 text-base text-night outline-none placeholder:text-muted/80"
            />
          </div>
          {listOpen && (
            <ul id="hero-dest-list" role="listbox" className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-line bg-paper shadow-lift">
              <li>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setDest(null); setQ(""); setListOpen(false); }} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-signal hover:bg-surface">
                  {f.anywhere}
                </button>
              </li>
              {matches.map((d) => (
                <li key={d.id} role="option" aria-selected={dest === d.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setDest(d.id);
                      setQ(d.name[locale]);
                      setListOpen(false);
                    }}
                    className="flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left hover:bg-surface"
                  >
                    <span className="text-night">{d.name[locale]}</span>
                    <span className="text-xs text-muted">{d.country[locale]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Duration */}
        <div className="px-2 md:px-4">
          <label htmlFor="hero-days" className={fieldLabel}>{f.duration}</label>
          <select id="hero-days" value={days} onChange={(e) => setDays(+e.target.value)} className="mt-1 w-full bg-transparent py-1 text-base text-night outline-none">
            {DAYS.map((d) => <option key={d} value={d}>{f.days(d)}</option>)}
          </select>
        </div>

        {/* Travellers */}
        <div className="px-2 md:px-4">
          <span className={fieldLabel} id="hero-trav">{f.travellers}</span>
          <div className="mt-1 flex items-center gap-3" role="group" aria-labelledby="hero-trav">
            <button type="button" className={stepBtn} onClick={() => setTravellers((n) => Math.max(1, n - 1))} disabled={travellers <= 1} aria-label="−"><Minus className="size-3.5" aria-hidden /></button>
            <span className="min-w-[5.5rem] text-center text-base text-night tabular-nums" aria-live="polite">{f.people(travellers)}</span>
            <button type="button" className={stepBtn} onClick={() => setTravellers((n) => Math.min(12, n + 1))} disabled={travellers >= 12} aria-label="+"><Plus className="size-3.5" aria-hidden /></button>
          </div>
        </div>

        <div className="flex items-center gap-2 px-2 md:pl-4">
          <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="grid size-12 shrink-0 place-items-center rounded-full border border-line text-night hover:border-night" aria-label={more ? f.less : f.more}>
            <SlidersHorizontal className="size-4" aria-hidden />
          </button>
          <button type="submit" className="inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-rail px-6 font-medium text-white transition-colors hover:bg-rail-dark md:flex-none">
            {f.start} <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {more && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3 grid gap-4 border-t border-line px-2 pt-4 md:grid-cols-[1.6fr_1fr_1fr] md:px-4">
              <fieldset>
                <legend className={fieldLabel}>{f.interests}</legend>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {INTERESTS.map((t) => {
                    const on = picked.includes(t);
                    return (
                      <button key={t} type="button" onClick={() => toggle(t)} aria-pressed={on} className={cn("rounded-full border px-3 py-1 text-sm transition-colors", on ? "border-night bg-night text-paper" : "border-line text-ink hover:border-night/40")}>
                        {c.interests[t]}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <div>
                <label htmlFor="hero-budget" className={fieldLabel}>{f.budget}</label>
                <div className="mt-2 flex items-baseline gap-2">
                  <input id="hero-budget" type="range" min={locale === "sv" ? 3000 : 300} max={locale === "sv" ? 40000 : 3600} step={locale === "sv" ? 500 : 50} value={budget} onChange={(e) => setBudget(+e.target.value)} className="w-full accent-[#b8573a]" />
                  <span className="whitespace-nowrap font-mono text-sm text-night">{new Intl.NumberFormat(locale === "sv" ? "sv-SE" : "en-GB", { style: "currency", currency, maximumFractionDigits: 0 }).format(budget)}</span>
                </div>
              </div>
              <fieldset>
                <legend className={fieldLabel}>{f.style}</legend>
                <div className="mt-2 inline-flex rounded-full border border-line p-0.5">
                  {(["slow", "balanced", "fast"] as const).map((s) => (
                    <button key={s} type="button" onClick={() => setStyle(s)} aria-pressed={style === s} className={cn("rounded-full px-3.5 py-1 text-sm", style === s ? "bg-night text-paper" : "text-ink hover:text-night")}>
                      {f.styles[s]}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
