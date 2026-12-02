"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, MapPin, Minus, Plus } from "lucide-react";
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

  const lbl = "block text-xs text-[#4a5560]";
  const field = "mt-1 w-full rounded-md border border-[#d8c6aa] bg-transparent px-3 py-2.5 text-[#0b1f2d] outline-none focus:border-[#0b1f2d] [color-scheme:light] [&>option]:bg-white [&>option]:text-[#0b1f2d]";
  const stepBtn = "grid size-9 place-items-center rounded-full border border-[#d8c6aa] text-[#0b1f2d] hover:border-[#0b1f2d] disabled:opacity-30";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start();
      }}
      className="space-y-3"
    >
      <div className="relative">
        <label htmlFor="hero-dest" className={lbl}>{f.destination}</label>
        <div className="relative">
          <MapPin className="pointer-events-none absolute left-3 top-1/2 mt-0.5 size-4 -translate-y-1/2 text-[#a93a25]" aria-hidden />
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
            className={cn(field, "pl-9 placeholder:text-[#4a5560]/70")}
          />
        </div>
        {listOpen && (
          <ul id="hero-dest-list" role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-md border border-[#d8c6aa] bg-[#f6efe3] text-[#0b1f2d] shadow-lift">
            <li>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setDest(null); setQ(""); setListOpen(false); }} className="w-full px-3 py-2 text-left text-sm text-[#a93a25] hover:bg-[#ebdfcd]">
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
                  className="flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left hover:bg-[#ebdfcd]"
                >
                  <span>{d.name[locale]}</span>
                  <span className="text-xs text-[#4a5560]">{d.country[locale]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className={lbl}>{f.duration}
          <select value={days} onChange={(e) => setDays(+e.target.value)} className={field}>
            {DAYS.map((d) => <option key={d} value={d}>{f.days(d)}</option>)}
          </select>
        </label>
        <div>
          <span className={lbl} id="hero-trav">{f.travellers}</span>
          <div className="mt-1 flex h-[46px] items-center justify-between" role="group" aria-labelledby="hero-trav">
            <button type="button" className={stepBtn} onClick={() => setTravellers((n) => Math.max(1, n - 1))} disabled={travellers <= 1} aria-label="−"><Minus className="size-3.5" aria-hidden /></button>
            <span className="font-mono text-[#0b1f2d] tabular-nums" aria-live="polite">{travellers}</span>
            <button type="button" className={stepBtn} onClick={() => setTravellers((n) => Math.min(12, n + 1))} disabled={travellers >= 12} aria-label="+"><Plus className="size-3.5" aria-hidden /></button>
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="hero-budget" className={lbl}>{f.budget}</label>
        <div className="mt-1 flex items-center gap-3">
          <input id="hero-budget" type="range" min={locale === "sv" ? 3000 : 300} max={locale === "sv" ? 40000 : 3600} step={locale === "sv" ? 500 : 50} value={budget} onChange={(e) => setBudget(+e.target.value)} className="w-full accent-[#c4452d]" />
          <span className="whitespace-nowrap font-mono text-sm text-[#0b1f2d]">{new Intl.NumberFormat(locale === "sv" ? "sv-SE" : "en-GB", { style: "currency", currency, maximumFractionDigits: 0 }).format(budget)}</span>
        </div>
      </div>

      <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="text-xs text-[#4a5560] underline underline-offset-4 hover:text-[#0b1f2d]">
        {more ? f.less : f.more}
      </button>

      <AnimatePresence initial={false}>
        {more && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-3 overflow-hidden">
            <fieldset>
              <legend className={lbl}>{f.interests}</legend>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {INTERESTS.map((t) => {
                  const on = picked.includes(t);
                  return (
                    <button key={t} type="button" onClick={() => toggle(t)} aria-pressed={on} className={cn("rounded-full border px-2.5 py-1 text-xs transition-colors", on ? "border-[#0b1f2d] bg-[#0b1f2d] text-[#f1e8da]" : "border-[#d8c6aa] text-[#0b1f2d] hover:border-[#0b1f2d]")}>
                      {c.interests[t]}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <fieldset>
              <legend className={lbl}>{f.style}</legend>
              <div className="mt-1.5 grid grid-cols-3 overflow-hidden rounded-md border border-[#d8c6aa]">
                {(["slow", "balanced", "fast"] as const).map((s) => (
                  <button key={s} type="button" onClick={() => setStyle(s)} aria-pressed={style === s} className={cn("py-1.5 text-xs", style === s ? "bg-[#0b1f2d] text-[#f1e8da]" : "text-[#0b1f2d] hover:bg-[#ebdfcd]")}>
                    {f.styles[s]}
                  </button>
                ))}
              </div>
            </fieldset>
          </motion.div>
        )}
      </AnimatePresence>

      <button type="submit" className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-rail py-3 font-medium text-white transition-colors hover:bg-rail-dark">
        {f.start} <ArrowRight className="size-4" aria-hidden />
      </button>
    </form>
  );
}
