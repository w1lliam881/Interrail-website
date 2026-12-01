"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Minus, Plus } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { countryNames, destinationById, destinations, type Tag } from "@/features/destinations/data";
import { suggestRoutes, type Pace, type PlanPrefs, type Priority, type Suggestion } from "@/features/route/candidates";
import { optimiseOrder } from "@/features/rail/engine";
import { tripActions, uid } from "@/features/trips/store";
import { currencyValues, preferenceValues, type Preference } from "@/features/trips/schema";
import { demo, getDemo, type PlanDraft } from "@/features/demo/store";
import { defineCopy, useCopy } from "@/i18n/copy";
import { toast } from "@/features/ui/toast";
import { DestinationBrowser } from "@/components/trips/destination-picker";
import { PlacePicker } from "@/components/planner/place-picker";
import { WhereStep } from "@/components/planner/where-step";
import { effectiveCountries, regionById, type GeoSelection } from "@/features/geo/regions";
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

const planCopy = defineCopy({
  sv: {
    prefilled: "Vi har fyllt i dina val",
    days: (n: number) => `${n} dagar`,
    travellers: (n: number) => (n === 1 ? "1 resenär" : `${n} resenärer`),
    budget: "budget",
    suggestNow: "Visa förslag direkt",
    clear: "Dölj",
    scratch: "Börja från början",
    scratchBody: "Välj platser själv – eller skapa en tom resa och bygg den i arbetsytan.",
    empty: "Skapa en tom resa",
    emptyName: "Ny resa",
  },
  en: {
    prefilled: "We've filled in your choices",
    days: (n: number) => `${n} days`,
    travellers: (n: number) => (n === 1 ? "1 traveller" : `${n} travellers`),
    budget: "budget",
    suggestNow: "Show suggestions now",
    clear: "Hide",
    scratch: "Start from scratch",
    scratchBody: "Pick places yourself – or create an empty trip and build it in the workspace.",
    empty: "Create an empty trip",
    emptyName: "New trip",
  },
});

const STEPS = ["where", "when", "style", "suggest"] as const;
type Step = (typeof STEPS)[number] | "manual";

/** The planner: 1. where → 2. when → 3. style → 4. suggested routes → the trip workspace (customise, map, save). */
function Planner() {
  const { t, locale } = useI18n();
  const p = t.planner;
  const router = useRouter();
  const params = useSearchParams();
  const preset = params.get("add");
  const qCountries = (params.get("countries") ?? "").split(",").filter((c) => countryNames[c]);
  const qRegions = (params.get("regions") ?? "").split(",").filter((r) => regionById[r]);
  const [step, setStep] = useState<Step>("where");
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(defaultStart());
  const qFrom = params.get("from");
  const qNights = Number(params.get("nights"));
  const qTrav = Number(params.get("travellers"));
  const [travellers, setTravellers] = useState(qTrav >= 1 && qTrav <= 20 ? Math.round(qTrav) : 1);
  const [geo, setGeo] = useState<GeoSelection>({ countries: qCountries, regions: qRegions });
  const [focusCc, setFocusCc] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<PlanPrefs>({
    originId: qFrom && destinationById[qFrom] ? qFrom : "stockholm", nights: qNights >= 3 && qNights <= 30 ? Math.round(qNights) : 14, pace: "balanced", interests: [], countries: [],
    must: preset && destinationById[preset] ? [preset] : [], avoid: [], priorities: [], allowNearby: false,
  });
  const [list, setList] = useState<Suggestion[]>([]);
  const [selected, setSelected] = useState(0);
  const [picked, setPicked] = useState<string[]>(preset && destinationById[preset] ? [preset] : []);
  const [budget, setBudget] = useState(0);
  const [currency, setCurrency] = useState<(typeof currencyValues)[number]>(locale === "sv" ? "SEK" : "EUR");
  const [prefill, setPrefill] = useState<PlanDraft | null>(null);
  const pc = useCopy(planCopy);
  const applied = useRef(false);
  // Preferences from Home (the shared plan draft) and/or URL params (?destination=&days=&budget=&travellers=&interests=&style=).
  useEffect(() => {
    if (applied.current) return;
    applied.current = true;
    const d: PlanDraft = { ...(getDemo().planDraft ?? {}) };
    const q = (k: string) => params.get(k);
    if (q("destination")) d.destinationId = q("destination")!;
    if (q("days")) d.days = Number(q("days"));
    if (q("budget")) d.budget = Number(q("budget"));
    if (q("currency")) d.currency = q("currency")!;
    if (q("travellers")) d.travellers = Number(q("travellers"));
    if (q("interests")) d.interests = q("interests")!.split(",").filter((x) => TAGS.includes(x as Tag)) as Tag[];
    if (q("style") && ["slow", "balanced", "fast"].includes(q("style")!)) d.style = q("style") as PlanDraft["style"];
    if (q("countries") && !d.countries) d.countries = qCountries;
    if (!Object.keys(d).length) return;
    const dest = d.destinationId && destinationById[d.destinationId] ? d.destinationId : null;
    setPrefs((x) => ({
      ...x,
      nights: d.days && d.days >= 2 ? Math.min(30, Math.max(3, Math.round(d.days) - 1)) : x.nights,
      interests: d.interests?.length ? d.interests.filter((t) => TAGS.includes(t)) : x.interests,
      pace: d.style ?? x.pace,
      must: dest && !x.must.includes(dest) ? [...x.must, dest] : x.must,
    }));
    if (dest) setPicked((x) => (x.includes(dest) ? x : [...x, dest]));
    if (d.travellers && d.travellers >= 1) setTravellers(Math.min(20, Math.round(d.travellers)));
    if (d.budget && d.budget > 0) setBudget(Math.round(d.budget));
    if (d.currency && (currencyValues as readonly string[]).includes(d.currency)) setCurrency(d.currency as (typeof currencyValues)[number]);
    if (d.countries?.length) setGeo((g) => ({ ...g, countries: d.countries!.filter((c) => countryNames[c]) }));
    setPrefill({ ...d, destinationId: dest ?? undefined });
    if (getDemo().planDraft) demo.setPlanDraft(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const set = <K extends keyof PlanPrefs>(k: K, v: PlanPrefs[K]) => setPrefs((x) => ({ ...x, [k]: v }));
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const origins = useMemo(() => [...destinations].sort((a, b) => a.country[locale].localeCompare(b.country[locale], locale) || a.name[locale].localeCompare(b.name[locale], locale)), [locale]);
  const ccs = useMemo(() => [...new Set(destinations.map((d) => d.cc))].sort((a, b) => countryNames[a][locale].localeCompare(countryNames[b][locale], locale)), [locale]);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(startDate);
  const hasGeo = geo.countries.length > 0 || geo.regions.length > 0;
  const full: PlanPrefs = { ...prefs, countries: geo.countries, regions: geo.regions };
  const go = (s: Step) => { setStep(s); if (typeof window !== "undefined") window.scrollTo({ top: 0 }); };
  const suggest = () => { setList(suggestRoutes(full)); setSelected(0); go("suggest"); };

  const create = (stops: { destinationId: string; nights: number }[], alternatives: Suggestion[] = []) => {
    const last = destinationById[stops[stops.length - 1]?.destinationId];
    const trip = tripActions.create({
      name: name.trim() || (last ? p.autoName(destinationById[prefs.originId].name[locale], last.name[locale]) : t.app.form.title),
      startDate, originId: prefs.originId, budget, currency,
      preferences: prefs.interests.filter((x) => (preferenceValues as readonly string[]).includes(x)) as Preference[],
      travellers, style: prefs.pace,
    });
    if (!stops.length) return router.push(`/trips/${trip.id}?tab=itinerary`);
    tripActions.update(trip.id, {
      stops: stops.map((s) => ({ id: uid(), destinationId: s.destinationId, nights: s.nights, note: "" })),
      savedRoutes: alternatives.map((a) => ({ id: uid(), name: label(a), createdAt: new Date().toISOString(), stops: a.stops })),
    });
    router.push(`/trips/${trip.id}`);
    if (alternatives.length) toast(p.savedAlternatives);
  };
  const label = (s: Suggestion) => (s.regionId ? regionById[s.regionId].name[locale] : p.kinds[s.kind]);

  const stepIndex = step === "manual" ? 0 : STEPS.indexOf(step);
  const Stepper = () => (
    <nav aria-label={p.stepsLabel} className="border-b border-line bg-shade/80">
      <ol className="mx-auto flex max-w-[96rem] items-center gap-1 overflow-x-auto px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] sm:px-8">
        {[...STEPS, "save" as const].map((s, i) => {
          const done = i < stepIndex, current = i === stepIndex;
          const canGo = done && s !== "save";
          return (
            <li key={s} className="flex shrink-0 items-center gap-1">
              {i > 0 && <span className={cn("mx-1 h-px w-5 sm:w-8", i <= stepIndex ? "bg-rail" : "bg-line")} aria-hidden />}
              <button type="button" disabled={!canGo} onClick={() => canGo && go(s as Step)} aria-current={current ? "step" : undefined}
                className={cn("inline-flex items-center gap-2 rounded-full px-2.5 py-1.5", current ? "bg-rail text-white" : done ? "text-night hover:bg-paper" : "text-muted")}>
                <span className={cn("grid size-5 place-items-center rounded-full border text-[10px]", current ? "border-white/60" : done ? "border-rail text-signal" : "border-line")}>{done ? "✓" : i + 1}</span>
                {p.steps[s]}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );

  return (
    <>
    {step !== "manual" && <Stepper />}
    <AnimatePresence mode="wait">
      {step === "where" && (
        <motion.div key="where" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -16 }}>
          {prefill && <PrefillBar />}
          <WhereStep selection={geo} onChange={setGeo} focusCc={focusCc} setFocusCc={setFocusCc} onNext={() => go("when")} onSkip={() => go("manual")} onSuggestNow={suggest} />
        </motion.div>
      )}

      {step === "when" && (
        <motion.div key="when" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="mx-auto max-w-3xl px-4 py-10 sm:px-8 md:py-14">
          <GeoSummary />
          <h1 className="mt-4 font-serif text-5xl text-night">{p.whenTitle}</h1>
          <p className="mt-3 max-w-xl text-ink/75">{p.whenBody}</p>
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
          <Nav back="where" next={() => go("style")} disabled={!validDate} />
        </motion.div>
      )}

      {step === "style" && (
        <motion.div key="style" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="mx-auto max-w-3xl px-4 py-10 sm:px-8 md:py-14">
          <GeoSummary />
          <h1 className="mt-4 font-serif text-5xl text-night">{p.styleTitle}</h1>
          <p className="mt-3 max-w-xl text-ink/75">{p.styleBody}</p>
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
          {hasGeo && (
            <label className="mt-8 flex cursor-pointer items-start gap-3 rounded-md border border-line p-4">
              <input type="checkbox" checked={!!prefs.allowNearby} onChange={(e) => set("allowNearby", e.target.checked)} className="mt-1 size-4 accent-[#C4452D]" />
              <span><span className="block text-night">{p.nearby}</span><span className="text-sm text-muted">{p.nearbyHint}</span></span>
            </label>
          )}
          <details className="group mt-8 border-t border-line pt-5">
            <summary className="cursor-pointer list-none font-medium text-night"><span className="underline decoration-line underline-offset-4 group-open:decoration-signal">{p.more}</span></summary>
            <div className="mt-6 space-y-6">
              <PlacePicker label={p.must} value={prefs.must} onChange={(v) => set("must", v)} exclude={[prefs.originId, ...prefs.avoid]} />
              <PlacePicker label={p.avoid} value={prefs.avoid} onChange={(v) => set("avoid", v)} exclude={[prefs.originId, ...prefs.must]} />
            </div>
          </details>
          <Nav back="when" next={suggest} nextLabel={p.suggest} disabled={!validDate} />
        </motion.div>
      )}

      {step === "suggest" && (
        <motion.div key="suggest" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="lg:grid lg:grid-cols-[minmax(26rem,36rem)_1fr]">
          <div className="sticky top-16 z-10 h-[34svh] border-b border-line lg:order-2 lg:h-[calc(100svh-4rem)] lg:border-b-0 lg:border-l">
            {list[selected] && <SuggestionMap key={list[selected].id} originId={prefs.originId} s={list[selected]} />}
          </div>
          <div className="px-4 pb-16 pt-6 sm:px-8 lg:order-1 lg:pt-8">
            <button onClick={() => go("style")} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-night"><ArrowLeft className="size-4" aria-hidden /> {p.back}</button>
            <div className="mt-5"><GeoSummary /></div>
            <h1 className="mt-3 font-serif text-4xl text-night">{p.s2Title}</h1>
            <p className="mt-2 text-ink/75">{hasGeo ? p.s2BodyGeo(list.length) : p.s2BodyOpen(list.length)}</p>
            {list.length === 0 ? (
              <p className="mt-8 text-ink/80">{p.none}</p>
            ) : (
              <>
                <div className="mt-6 space-y-3">
                  {list.map((s, i) => (
                    <SuggestionCard key={s.id} s={s} originId={prefs.originId} selected={i === selected} onSelect={() => setSelected(i)} onChoose={() => create(s.stops, list.filter((x) => x.id !== s.id))} title={label(s)} />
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
          <button onClick={() => go("where")} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-night"><ArrowLeft className="size-4" aria-hidden /> {t.wizard.back}</button>
          <p className="mt-6 text-sm text-muted">{pc.scratch}</p>
          <h1 className="mt-1 font-serif text-5xl text-night">{t.wizard.step2Title}</h1>
          <p className="mt-3 max-w-xl text-ink/75">{t.wizard.step2Body}</p>
          <div className="mt-8 grid gap-4 border-y border-line py-5 sm:grid-cols-4">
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
          <p className="mt-4 text-sm text-muted">{pc.scratchBody} <button type="button" disabled={!validDate} onClick={() => { if (!name.trim()) setName(pc.emptyName); create([]); }} className="text-night underline decoration-line underline-offset-4 hover:decoration-signal">{pc.empty}</button></p>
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
    </>
  );

  function PrefillBar() {
    const dest = prefill?.destinationId ? destinationById[prefill.destinationId] : null;
    const bits = [
      dest?.name[locale],
      prefill?.days ? pc.days(prefill.days) : null,
      prefill?.travellers ? pc.travellers(prefill.travellers) : null,
      budget ? `${pc.budget} ${budget.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB")} ${currency}` : null,
      prefill?.style ? p.paces[prefill.style] : null,
      ...(prefill?.interests ?? []).map((x) => t.tags[x]),
    ].filter(Boolean);
    return (
      <div className="border-b border-line bg-paper" data-testid="prefill">
        <div className="mx-auto flex max-w-[96rem] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm sm:px-8">
          <span className="text-signal">{pc.prefilled}</span>
          <span className="text-ink">{bits.join(" · ")}</span>
          <span className="ml-auto flex items-center gap-4">
            <button type="button" onClick={suggest} className="rounded-sm bg-rail px-3 py-1.5 font-medium text-white hover:bg-rail-dark">{pc.suggestNow}</button>
            <button type="button" onClick={() => setPrefill(null)} className="text-muted hover:text-night">{pc.clear}</button>
          </span>
        </div>
      </div>
    );
  }

  function GeoSummary() {
    const eff = effectiveCountries(geo);
    return (
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-sand">{p.yourChoice}</span>
        <span className="text-ink/85">{eff.length ? [...geo.regions.map((r) => regionById[r].name[locale]), ...geo.countries.map((c) => countryNames[c][locale])].join(" · ") : p.allEurope}</span>
        <button type="button" onClick={() => go("where")} className="text-muted underline decoration-line underline-offset-4 hover:text-night">{p.change}</button>
      </p>
    );
  }

  function Nav({ back, next, nextLabel, disabled }: { back: Step; next: () => void; nextLabel?: string; disabled?: boolean }) {
    return (
      <div className="mt-10 flex flex-wrap items-center gap-4">
        <Button variant="signal" size="lg" disabled={disabled} onClick={next}>{nextLabel ?? p.next} <ArrowRight className="size-4" aria-hidden /></Button>
        <button type="button" onClick={() => go(back)} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-night"><ArrowLeft className="size-4" aria-hidden /> {p.prev}</button>
      </div>
    );
  }
}
