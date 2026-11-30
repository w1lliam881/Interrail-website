"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Minus, Plus } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { countryNames, destinationById, destinations, type Tag } from "@/features/destinations/data";
import { suggestRoutes, type Pace, type PlanPrefs, type Priority, type Suggestion } from "@/features/route/candidates";
import { optimiseOrder } from "@/features/rail/engine";
import { tripActions, uid } from "@/features/trips/store";
import { toast } from "@/features/ui/toast";
import { DestinationBrowser } from "@/components/trips/destination-picker";
import { PlacePicker } from "@/components/planner/place-picker";
import { CompareTable, SuggestionCard, SuggestionMap } from "@/components/planner/suggestion-view";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TAGS: Tag[] = ["mountains", "coast", "nature", "scenic", "city", "culture", "food", "nightlife"];
const PRIOS: Priority[] = ["lessTravel", "morePlaces", "fewerPlaces", "nature", "cities"];

function defaultStart() {
  const d = new Date();
  d.setDate(d.getDate() + 60);
  return d.toISOString().slice(0, 10);
}

export default function NewTripPage() {
  return (
    <Suspense>
      <Planner />
    </Suspense>
  );
}

const chip = (on: boolean) =>
  cn("rounded-full border px-3.5 py-1.5 text-sm transition-colors", on ? "border-night bg-night text-deep" : "border-line bg-surface text-ink hover:border-night/40");
const field = "mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2.5 text-night outline-none focus:border-night";

/** The planner: 1. your journey → 2. suggested routes (compare, explain) → 3. the journey workspace. */
function Planner() {
  const { t, locale } = useI18n();
  const p = t.planner;
  const router = useRouter();
  const params = useSearchParams();
  const preset = params.get("add");
  const [step, setStep] = useState<"prefs" | "suggest" | "manual">("prefs");
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(defaultStart());
  const qFrom = params.get("from");
  const qNights = Number(params.get("nights"));
  const qTrav = Number(params.get("travellers"));
  const [travellers, setTravellers] = useState(qTrav >= 1 && qTrav <= 20 ? Math.round(qTrav) : 1);
  const [prefs, setPrefs] = useState<PlanPrefs>({
    originId: qFrom && destinationById[qFrom] ? qFrom : "stockholm", nights: qNights >= 3 && qNights <= 30 ? Math.round(qNights) : 14, pace: "balanced", interests: [], countries: [],
    must: preset && destinationById[preset] ? [preset] : [], avoid: [], priorities: [],
  });
  const [list, setList] = useState<Suggestion[]>([]);
  const [selected, setSelected] = useState(0);
  const [picked, setPicked] = useState<string[]>(preset && destinationById[preset] ? [preset] : []);
  const set = <K extends keyof PlanPrefs>(k: K, v: PlanPrefs[K]) => setPrefs((x) => ({ ...x, [k]: v }));
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const origins = useMemo(() => [...destinations].sort((a, b) => a.country[locale].localeCompare(b.country[locale], locale) || a.name[locale].localeCompare(b.name[locale], locale)), [locale]);
  const ccs = useMemo(() => [...new Set(destinations.map((d) => d.cc))].sort((a, b) => countryNames[a][locale].localeCompare(countryNames[b][locale], locale)), [locale]);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(startDate);

  const create = (stops: { destinationId: string; nights: number }[], alternatives: Suggestion[] = []) => {
    const last = destinationById[stops[stops.length - 1]?.destinationId];
    const trip = tripActions.create({
      name: name.trim() || (last ? p.autoName(destinationById[prefs.originId].name[locale], last.name[locale]) : t.app.form.title),
      startDate, originId: prefs.originId, budget: 0, currency: locale === "sv" ? "SEK" : "EUR",
      preferences: prefs.interests.filter((x) => ["city", "coast", "mountains", "culture", "food", "nightlife"].includes(x)) as never,
      travellers,
    });
    tripActions.update(trip.id, {
      stops: stops.map((s) => ({ id: uid(), destinationId: s.destinationId, nights: s.nights, note: "" })),
      savedRoutes: alternatives.map((a) => ({ id: uid(), name: p.kinds[a.kind], createdAt: new Date().toISOString(), stops: a.stops })),
    });
    router.push(`/app/trips/${trip.id}`);
    if (alternatives.length) toast(p.savedAlternatives);
  };

  return (
    <AnimatePresence mode="wait">
      {step === "prefs" && (
        <motion.div key="prefs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -16 }} className="mx-auto max-w-3xl px-4 py-10 sm:px-8 md:py-14">
          <p className="text-sm text-muted">{p.step(1)}</p>
          <h1 className="mt-1 font-serif text-5xl text-night">{p.s1Title}</h1>
          <p className="mt-3 max-w-xl text-ink/75">{p.s1Body}</p>
          <Link href="/app/assistant" className="mt-4 inline-flex items-center gap-2 text-sm text-sand underline decoration-sand/40 underline-offset-4 hover:text-night">{t.nav.assistantCta}</Link>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <label className="block text-sm text-muted">{p.from}
              <select className={field} value={prefs.originId} onChange={(e) => set("originId", e.target.value)}>
                {ccs.map((cc) => (
                  <optgroup key={cc} label={countryNames[cc][locale]}>
                    {origins.filter((d) => d.cc === cc).map((d) => <option key={d.id} value={d.id}>{d.name[locale]}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="block text-sm text-muted">{p.start}
              <input type="date" className={field} value={startDate} onChange={(e) => setStartDate(e.target.value)} aria-invalid={!validDate} />
            </label>
            <label className="block text-sm text-muted sm:col-span-2">{p.nights} <span className="text-night">{p.nightsValue(prefs.nights)}</span>
              <input type="range" min={3} max={30} value={prefs.nights} onChange={(e) => set("nights", Number(e.target.value))} className="mt-3 w-full accent-[#C4452D]" />
            </label>
            <div className="text-sm text-muted">{p.travellers}
              <div className="mt-1.5 flex w-fit items-center rounded-md border border-line bg-surface">
                <button type="button" onClick={() => setTravellers((n) => Math.max(1, n - 1))} className="grid size-10 place-items-center text-ink" aria-label="−"><Minus className="size-4" aria-hidden /></button>
                <span className="w-10 text-center text-night" aria-live="polite">{travellers}</span>
                <button type="button" onClick={() => setTravellers((n) => Math.min(20, n + 1))} className="grid size-10 place-items-center text-ink" aria-label="+"><Plus className="size-4" aria-hidden /></button>
              </div>
            </div>
            <label className="block text-sm text-muted">{p.name}
              <input className={field} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
            </label>
          </div>

          <fieldset className="mt-10">
            <legend className="font-serif text-2xl text-night">{p.pace}</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {(["slow", "balanced", "fast"] as Pace[]).map((k) => (
                <button key={k} type="button" onClick={() => set("pace", k)} aria-pressed={prefs.pace === k} className={cn("rounded-md border p-4 text-left transition-colors", prefs.pace === k ? "border-night bg-paper" : "border-line hover:border-night/40")}>
                  <span className="block font-medium text-night">{p.paces[k]}</span>
                  <span className="text-sm text-muted">{p.paceHint[k]}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-10">
            <legend className="font-serif text-2xl text-night">{p.interests}</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {TAGS.map((tg) => <button key={tg} type="button" aria-pressed={prefs.interests.includes(tg)} onClick={() => set("interests", toggle(prefs.interests, tg))} className={chip(prefs.interests.includes(tg))}>{t.tags[tg]}</button>)}
            </div>
          </fieldset>

          <fieldset className="mt-8">
            <legend className="text-sm text-muted">{p.priorities}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PRIOS.map((pr) => <button key={pr} type="button" aria-pressed={prefs.priorities.includes(pr)} onClick={() => set("priorities", toggle(prefs.priorities, pr))} className={chip(prefs.priorities.includes(pr))}>{p.prio[pr]}</button>)}
            </div>
          </fieldset>

          <details className="group mt-8 border-t border-line pt-5">
            <summary className="cursor-pointer list-none font-medium text-night"><span className="underline decoration-line underline-offset-4 group-open:decoration-signal">{p.more}</span></summary>
            <div className="mt-6 space-y-6">
              <div>
                <p className="text-sm text-muted">{p.countries}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ccs.map((cc) => <button key={cc} type="button" aria-pressed={prefs.countries.includes(cc)} onClick={() => set("countries", toggle(prefs.countries, cc))} className={cn(chip(prefs.countries.includes(cc)), "px-3 py-1 text-xs")}>{countryNames[cc][locale]}</button>)}
                </div>
              </div>
              <PlacePicker label={p.must} value={prefs.must} onChange={(v) => set("must", v)} exclude={[prefs.originId, ...prefs.avoid]} />
              <PlacePicker label={p.avoid} value={prefs.avoid} onChange={(v) => set("avoid", v)} exclude={[prefs.originId, ...prefs.must]} />
            </div>
          </details>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Button variant="signal" size="lg" disabled={!validDate} onClick={() => { setList(suggestRoutes(prefs)); setSelected(0); setStep("suggest"); }}>
              {p.suggest} <ArrowRight className="size-4" aria-hidden />
            </Button>
            <button type="button" onClick={() => setStep("manual")} className="text-night underline decoration-line underline-offset-4 hover:decoration-signal">{p.manual}</button>
          </div>
        </motion.div>
      )}

      {step === "suggest" && (
        <motion.div key="suggest" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="lg:grid lg:grid-cols-[minmax(26rem,36rem)_1fr]">
          <div className="sticky top-16 z-10 h-[34svh] border-b border-line lg:order-2 lg:h-[calc(100svh-4rem)] lg:border-b-0 lg:border-l">
            {list[selected] && <SuggestionMap key={list[selected].id} originId={prefs.originId} s={list[selected]} />}
          </div>
          <div className="px-4 pb-16 pt-6 sm:px-8 lg:order-1 lg:pt-8">
            <button onClick={() => setStep("prefs")} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-night"><ArrowLeft className="size-4" aria-hidden /> {p.back}</button>
            <p className="mt-6 text-sm text-muted">{p.step(2)}</p>
            <h1 className="mt-1 font-serif text-4xl text-night">{p.s2Title}</h1>
            <p className="mt-2 text-ink/75">{p.s2Body}</p>
            {list.length === 0 ? (
              <p className="mt-8 text-ink/80">{p.none}</p>
            ) : (
              <>
                <div className="mt-6 space-y-3">
                  {list.map((s, i) => (
                    <SuggestionCard key={s.id} s={s} originId={prefs.originId} selected={i === selected} onSelect={() => setSelected(i)} onChoose={() => create(s.stops, list.filter((x) => x.id !== s.id))} />
                  ))}
                </div>
                {list.length > 1 && (
                  <section className="mt-10">
                    <h2 className="font-serif text-2xl text-night">{p.compare}</h2>
                    <div className="mt-3"><CompareTable list={list} /></div>
                  </section>
                )}
              </>
            )}
          </div>
        </motion.div>
      )}

      {step === "manual" && (
        <motion.div key="manual" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} className="mx-auto max-w-6xl px-4 py-10 sm:px-8 md:py-14">
          <button onClick={() => setStep("prefs")} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-night"><ArrowLeft className="size-4" aria-hidden /> {t.wizard.back}</button>
          <h1 className="mt-4 font-serif text-5xl text-night">{t.wizard.step2Title}</h1>
          <p className="mt-3 max-w-xl text-ink/75">{t.wizard.step2Body}</p>
          <div className="mt-8">
            <DestinationBrowser inRoute={new Set(picked)} onAdd={(id) => setPicked((x) => [...x, id])} onRemove={(id) => setPicked((x) => x.filter((y) => y !== id))} addedLabel={t.wizard.chosen} />
          </div>
          <div className="sticky bottom-20 z-20 mt-10 flex flex-wrap items-center justify-between gap-3 rounded-full border border-line bg-paper py-2 pl-6 pr-2 text-night shadow-lift md:bottom-6">
            <span className="text-sm">{t.wizard.selected(picked.length)}</span>
            <Button
              variant="signal"
              disabled={!picked.length || !validDate}
              onClick={() => {
                const others = picked.filter((id) => id !== prefs.originId);
                const per = prefs.pace === "slow" ? 3 : prefs.pace === "fast" ? 1 : 2;
                create(optimiseOrder(prefs.originId, others, "balanced").map((i) => ({ destinationId: others[i], nights: per })));
              }}
            >
              {t.wizard.create}
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
