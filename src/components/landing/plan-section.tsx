"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Minus, Plus, Route, Shuffle } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { destinations } from "@/features/destinations/data";
import { passOptions } from "@/features/pass/catalog";
import { usePassName } from "@/components/trips/pass-section";
import { Kicker } from "@/components/ui/kicker";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Mode = "manual" | "auto";
const field = "mt-1.5 w-full rounded-md border border-line bg-surface px-3.5 py-3 text-night outline-none transition-colors focus:border-forest";

/**
 * 02 · The planner's front door. Two ways in – build it yourself or be surprised – and the four basics.
 * Everything is handed to /app/trips/new as URL parameters, where the full four-step planner takes over.
 */
export function PlanSection() {
  const { t, locale } = useI18n();
  const p = t.landing.plan;
  const router = useRouter();
  const passName = usePassName();
  const [mode, setMode] = useState<Mode>("auto");
  const [from, setFrom] = useState("stockholm");
  const [days, setDays] = useState(14);
  const [travellers, setTravellers] = useState(2);
  const [pass, setPass] = useState("");
  const origins = useMemo(() => [...destinations].sort((a, b) => a.name[locale].localeCompare(b.name[locale], locale)), [locale]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams({ from, nights: String(days - 1), travellers: String(travellers), method: mode, ...(pass ? { pass } : {}) });
    router.push(`/app/trips/new?${q}`);
  };

  return (
    <section className="border-b border-line bg-band" aria-labelledby="plan-h">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-8 md:py-28 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5 lg:pt-4">
          <Kicker no={2}>{p.kicker}</Kicker>
          <h2 id="plan-h" className="mt-4 font-serif text-[clamp(2.25rem,5vw,4rem)] leading-[1.02] text-night">{p.title}</h2>
          <p className="mt-4 max-w-md text-lg text-ink">{p.body}</p>
        </div>

        {/* The form is a ticket: the choice on top, the details below the perforation. */}
        <form onSubmit={submit} className="relative overflow-hidden rounded-lg border border-line bg-surface shadow-soft lg:col-span-7">
          <fieldset className="p-5 sm:p-7">
            <legend className="sr-only">{p.modes}</legend>
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={p.modes}>
              {(["manual", "auto"] as const).map((m) => {
                const on = mode === m;
                const Icon = m === "manual" ? Route : Shuffle;
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setMode(m)}
                    className={cn("group flex gap-3 rounded-md border p-4 text-left transition-colors", on ? "border-forest bg-paper" : "border-line hover:border-night/40")}
                  >
                    <span className={cn("grid size-10 shrink-0 place-items-center rounded-full transition-colors", on ? "bg-forest text-ivory" : "bg-paper text-leaf")}><Icon className="size-5" aria-hidden /></span>
                    <span>
                      <span className="block font-medium text-night">{p[m].title}</span>
                      <span className="mt-0.5 block text-sm leading-snug text-muted">{p[m].body}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="relative" aria-hidden>
            <span className="absolute -left-3 top-1/2 size-6 -translate-y-1/2 rounded-full border border-line bg-band" />
            <span className="absolute -right-3 top-1/2 size-6 -translate-y-1/2 rounded-full border border-line bg-band" />
            <div className="mx-6 border-t-2 border-dashed border-line-strong/70" />
          </div>

          <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
            <label className="block text-sm text-muted sm:col-span-2">
              {p.from}
              <select value={from} onChange={(e) => setFrom(e.target.value)} className={field}>
                {origins.map((d) => <option key={d.id} value={d.id}>{d.name[locale]}</option>)}
              </select>
            </label>
            <Stepper label={p.days} value={days} min={4} max={31} format={p.daysValue} onChange={setDays} less={p.less(p.days)} more={p.more(p.days)} />
            <Stepper label={p.travellers} value={travellers} min={1} max={20} format={p.travellersValue} onChange={setTravellers} less={p.less(p.travellers)} more={p.more(p.travellers)} />
            <label className="block text-sm text-muted sm:col-span-2">
              {p.pass}
              <select value={pass} onChange={(e) => setPass(e.target.value)} className={field}>
                <option value="">{p.noPass}</option>
                {passOptions.map((o) => <option key={o.id} value={o.id}>{passName(o)}</option>)}
              </select>
            </label>
            <Button type="submit" size="lg" className="group mt-1 w-full sm:col-span-2">
              {p.submit[mode]} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}

/** A number you nudge rather than type – reliable on phones, and it can never hold an invalid value. */
function Stepper({ label, value, min, max, format, onChange, less, more }: { label: string; value: number; min: number; max: number; format: (n: number) => string; onChange: (n: number) => void; less: string; more: string }) {
  const btn = "grid size-11 shrink-0 place-items-center rounded-md text-night transition-colors hover:bg-paper disabled:opacity-35 disabled:hover:bg-transparent";
  return (
    <div role="group" aria-label={label} className="text-sm text-muted">
      {label}
      <div className="mt-1.5 flex items-center justify-between rounded-md border border-line bg-surface p-0.5">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={less} className={btn}><Minus className="size-4" aria-hidden /></button>
        <output aria-live="polite" className="font-mono text-base tabular-nums text-night">{format(value)}</output>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={more} className={btn}><Plus className="size-4" aria-hidden /></button>
      </div>
    </div>
  );
}
