"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Minus, Plus } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { countryNames, destinationById, destinations, type Tag } from "@/features/destinations/data";
import { distributeNights, dropCandidates, suggestRoutes, type Pace, type PlanPrefs, type Priority, type Suggestion } from "@/features/route/candidates";
import { optimiseOrder } from "@/features/rail/engine";
import { tripActions, uid } from "@/features/trips/store";
import { toast } from "@/features/ui/toast";
import { DestinationBrowser } from "@/components/trips/destination-picker";
import { PlacePicker } from "@/components/planner/place-picker";
import { WhereStep } from "@/components/planner/where-step";
import { passById, passOptions } from "@/features/pass/catalog";
import { maxStopsForPass } from "@/features/trips/journey";
import { estimateTrip } from "@/features/trips/estimate";
import { usePassName } from "@/components/trips/pass-section";
import { effectiveCountries, regionById, type GeoSelection } from "@/features/geo/regions";
import { CompareTable, SuggestionCard, SuggestionMap } from "@/components/planner/suggestion-view";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Interests in the traveller's words, mapped onto the destination tags we actually have. */
const INTERESTS = [
  { id: "nature", tags: ["nature", "mountains"] }, { id: "cities", tags: ["city"] }, { id: "culture", tags: ["culture"] },
  { id: "food", tags: ["food"] }, { id: "beaches", tags: ["coast"] }, { id: "nightlife", tags: ["nightlife"] },
  { id: "adventure", tags: ["mountains", "scenic"] }, { id: "smallTowns", tags: [] }, { id: "architecture", tags: ["culture", "city"] },
  { id: "local", tags: ["food", "culture"] }, { id: "scenic", tags: ["scenic"] },
] as const satisfies readonly { id: string; tags: readonly Tag[] }[];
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
  cn("rounded-full border px-3.5 py-1.5 text-sm transition-colors", on ? "border-forest bg-forest text-ivory" : "border-line bg-surface text-ink hover:border-night/40");
const field = "mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2.5 text-night outline-none focus:border-night";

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
    roundTrip: true, passId: params.get("pass") && passById[params.get("pass")!] ? params.get("pass")! : undefined,
  });
  const [list, setList] = useState<Suggestion[]>([]);
  const [travelMode, setTravelMode] = useState<"pass" | "tickets">("pass");
  const [budget, setBudget] = useState(params.get("budget")?.replace(/\D/g, "") ?? "");
  const [picks, setPicks] = useState<string[]>([]);
  const pickInterest = (id: string) => {
    const next = picks.includes(id) ? picks.filter((x) => x !== id) : [...picks, id];
    setPicks(next);
    const tags = [...new Set(next.flatMap((x) => INTERESTS.find((i) => i.id === x)?.tags ?? []))] as Tag[];
    setPrefs((x) => ({ ...x, interests: tags, smallTowns: next.includes("smallTowns") }));
  };
  const [selected, setSelected] = useState(0);
  const [picked, setPicked] = useState<string[]>(preset && destinationById[preset] ? [preset] : []);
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
      startDate, originId: prefs.originId, budget: Number(budget) || 0, currency: locale === "sv" ? "SEK" : "EUR",
      preferences: prefs.interests.filter((x) => ["city", "coast", "mountains", "culture", "food", "nightlife"].includes(x)) as never,
      travellers,
      planning: { roundTrip: prefs.roundTrip !== false && !prefs.endId, travelMode, budgetLevel: fitLevel(stops) },
    });
    tripActions.update(trip.id, {
      ...(prefs.passId ? { pass: { type: prefs.passId, validFrom: startDate, notes: "" } } : {}),
      stops: stops.map((s) => ({ id: uid(), destinationId: s.destinationId, nights: s.nights, note: "" })),
      savedRoutes: alternatives.map((a) => ({ id: uid(), name: label(a), createdAt: new Date().toISOString(), stops: a.stops })),
    });
    router.push(`/app/trips/${trip.id}`);
    if (alternatives.length) toast(p.savedAlternatives);
  };
  const passName = usePassName();
  const chosenPass = prefs.passId ? passById[prefs.passId] : null;
  const passHint = !chosenPass
    ? p.noPassHint
    : chosenPass.kind === "continuous"
      ? (prefs.nights + 1 > chosenPass.windowDays ? p.passTooShort(chosenPass.windowDays) : p.passContinuous)
      : prefs.nights + 1 > chosenPass.windowDays
        ? p.passTooShort(chosenPass.windowDays)
        : p.passFlexi(chosenPass.travelDays!, maxStopsForPass(chosenPass, prefs.roundTrip !== false));
  /** With a budget, choose the most comfortable level whose estimate fits it (estimates only). */
  const fitLevel = (stops: { destinationId: string; nights: number }[]) => {
    const b = Number(budget);
    if (!b) return "normal" as const;
    const probe = (lv: "budget" | "normal" | "comfort") => estimateTrip({
      id: "probe", name: "", startDate, originId: prefs.originId, budget: b, currency: locale === "sv" ? "SEK" : "EUR", preferences: [], isSample: false,
      stops: stops.map((x, i) => ({ id: String(i), destinationId: x.destinationId, nights: x.nights, note: "" })), trainDetails: [], pass: null, expenses: [], travellers,
      savedRoutes: [], stays: [], activities: [], customPlaces: [], bookings: [], createdAt: "", updatedAt: "",
      planning: { roundTrip: prefs.roundTrip !== false, budgetLevel: lv, costs: {}, reservationCost: null, passPrice: null, passPurchased: false, travelMode },
    }).total;
    return (["comfort", "normal", "budget"] as const).find((lv) => probe(lv) <= b) ?? "budget";
  };
  const label = (s: Suggestion) => (s.regionId ? regionById[s.regionId].name[locale] : p.kinds[s.kind]);

  const stepIndex = step === "manual" ? 0 : STEPS.indexOf(step);
  const Stepper = () => (
    <nav aria-label={p.stepsLabel} className="border-b border-line bg-paper/80">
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
          <WhereStep selection={geo} onChange={setGeo} focusCc={focusCc} setFocusCc={setFocusCc} onNext={() => go("when")} onSkip={() => go("manual")} onSuggestNow={suggest} />
        </motion.div>
      )}

      {step === "when" && (
        <motion.div key="when" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="mx-auto max-w-3xl px-4 py-10 sm:px-8 md:py-14">
          <GeoSummary />
          <h1 className="mt-4 font-serif text-5xl text-night">{p.whenTitle}</h1>
          <p className="mt-3 max-w-xl text-ink">{p.whenBody}</p>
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
            <fieldset className="sm:col-span-2">
              <legend className="text-sm text-muted">{p.length} <span className="text-night">{p.lengthValue(prefs.nights + 1, prefs.nights)}</span></legend>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {[7, 10, 14, 21].map((d) => (
                  <button key={d} type="button" aria-pressed={prefs.nights + 1 === d} onClick={() => set("nights", d - 1)} className={chip(prefs.nights + 1 === d)}>{p.days(d)}</button>
                ))}
                <label className="ml-1 inline-flex items-center gap-2 text-sm text-muted">{p.custom}
                  <input type="number" min={3} max={60} value={prefs.nights + 1} onChange={(e) => set("nights", Math.min(59, Math.max(2, (Number(e.target.value) || 3) - 1)))} className="w-20 rounded-md border border-line bg-surface px-2.5 py-1.5 text-night" />
                </label>
              </div>
            </fieldset>
            <fieldset className="sm:col-span-2">
              <legend className="text-sm text-muted">{p.travelMode}</legend>
              <div className="mt-2 inline-flex rounded-full border border-line bg-surface p-1" role="group">
                {(["pass", "tickets"] as const).map((m) => (
                  <button key={m} type="button" aria-pressed={travelMode === m} onClick={() => { setTravelMode(m); if (m === "tickets") set("passId", undefined); }}
                    className={cn("rounded-full px-4 py-2 text-sm transition-colors", travelMode === m ? "bg-forest text-ivory" : "text-ink hover:text-night")}>{p.modes[m]}</button>
                ))}
              </div>
            </fieldset>
            {travelMode === "pass" && <label className="block text-sm text-muted sm:col-span-2">{p.passLabel}
              <select className={field} value={prefs.passId ?? ""} onChange={(e) => set("passId", e.target.value || undefined)}>
                <option value="">{p.noPass}</option>
                <optgroup label={t.pass.kinds.flexi}>{passOptions.filter((o) => o.kind === "flexi").map((o) => <option key={o.id} value={o.id}>{passName(o)}</option>)}</optgroup>
                <optgroup label={t.pass.kinds.continuous}>{passOptions.filter((o) => o.kind === "continuous").map((o) => <option key={o.id} value={o.id}>{passName(o)}</option>)}</optgroup>
              </select>
              <span className="mt-1.5 block text-xs text-muted">{passHint}</span>
            </label>}
            <label className="block text-sm text-muted">{p.endsIn}
              <select className={field} value={prefs.endId ?? ""} onChange={(e) => setPrefs((x) => ({ ...x, endId: e.target.value || undefined, roundTrip: !e.target.value }))}>
                <option value="">{p.endsHome(destinationById[prefs.originId]?.name[locale] ?? "")}</option>
                {ccs.map((cc) => (
                  <optgroup key={cc} label={countryNames[cc][locale]}>
                    {origins.filter((d) => d.cc === cc && d.id !== prefs.originId).map((d) => <option key={d.id} value={d.id}>{d.name[locale]}</option>)}
                  </optgroup>
                ))}
              </select>
              <span className="mt-1.5 block text-xs text-muted">{prefs.endId ? p.endsHint : p.roundTripHint}</span>
            </label>
            <label className="block text-sm text-muted">{p.budgetLabel(locale === "sv" ? "SEK" : "EUR")}
              <input inputMode="numeric" className={field} value={budget} onChange={(e) => setBudget(e.target.value.replace(/[^\d]/g, ""))} placeholder={p.budgetPh} />
              <span className="mt-1.5 block text-xs text-muted">{p.budgetHint}</span>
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
          <p className="mt-3 max-w-xl text-ink">{p.styleBody}</p>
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
              {INTERESTS.map((it) => {
                const on = picks.includes(it.id);
                return <button key={it.id} type="button" aria-pressed={on} onClick={() => pickInterest(it.id)} className={chip(on)}>{p.interestLabels[it.id]}</button>;
              })}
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
              <input type="checkbox" checked={!!prefs.allowNearby} onChange={(e) => set("allowNearby", e.target.checked)} className="mt-1 size-4 accent-[#29483c]" />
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
          <fieldset className="mt-12">
            <legend className="font-serif text-2xl text-night">{p.howTitle}</legend>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button type="button" disabled={!validDate} onClick={suggest} className="group rounded-md border border-rail/60 bg-paper p-5 text-left transition-colors hover:border-rail disabled:opacity-50">
                <span className="block font-serif text-2xl text-night">{p.autoTitle}</span>
                <span className="mt-1 block text-sm text-ink">{p.autoBody}</span>
                <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-rail px-4 py-2 text-sm font-medium text-white group-hover:bg-forest-dark">{p.suggest} <ArrowRight className="size-4" aria-hidden /></span>
              </button>
              <button type="button" disabled={!validDate} onClick={() => go("manual")} className="group rounded-md border border-line p-5 text-left transition-colors hover:border-sand disabled:opacity-50">
                <span className="block font-serif text-2xl text-night">{p.manualTitle}</span>
                <span className="mt-1 block text-sm text-ink">{p.manualBody}</span>
                <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-medium text-night group-hover:border-sand">{p.manualCta} <ArrowRight className="size-4" aria-hidden /></span>
              </button>
            </div>
          </fieldset>
          <button type="button" onClick={() => go("when")} className="mt-8 inline-flex items-center gap-1.5 text-sm text-muted hover:text-night"><ArrowLeft className="size-4" aria-hidden /> {p.prev}</button>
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
            <p className="mt-2 text-ink">{hasGeo ? p.s2BodyGeo(list.length) : p.s2BodyOpen(list.length)}</p>
            {list.length === 0 ? (
              <p className="mt-8 text-ink">{p.none}</p>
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
          <h1 className="mt-4 font-serif text-5xl text-night">{t.wizard.step2Title}</h1>
          <p className="mt-3 max-w-xl text-ink">{t.wizard.step2Body}</p>
          <div className="mt-8">
            <DestinationBrowser inRoute={new Set(picked)} onAdd={(id) => setPicked((x) => [...x, id])} onRemove={(id) => setPicked((x) => x.filter((y) => y !== id))} addedLabel={t.wizard.chosen} />
          </div>
          <ManualBar />
        </motion.div>
      )}
    </AnimatePresence>
    </>
  );

  /** Manual planning: we order the user's places into a sensible round trip and check them against the pass – never removing anything. */
  function ManualBar() {
    const endId = prefs.endId && prefs.endId !== prefs.originId ? prefs.endId : undefined;
    const others = picked.filter((id) => id !== prefs.originId && id !== endId);
    const roundTrip = prefs.roundTrip !== false && !endId;
    const ordered = others.length ? optimiseOrder(prefs.originId, others, "balanced", roundTrip, endId).map((i) => others[i]) : [];
    const stops = distributeNights([...ordered, ...(endId && ordered.length ? [endId] : [])], prefs.nights);
    const travelDays = stops.length + (roundTrip && stops.length ? 1 : 0);
    const allowed = chosenPass?.kind === "flexi" ? chosenPass.travelDays! : Infinity;
    const over = travelDays > allowed;
    const tooMany = others.length > prefs.nights;
    const drops = over ? dropCandidates(prefs.originId, others, roundTrip, Math.min(2, travelDays - allowed + 1)) : [];
    const fitting = over ? passOptions.find((o) => o.kind === "flexi" && o.travelDays! >= travelDays && o.windowDays >= prefs.nights + 1) : null;
    return (
      <div className="sticky bottom-20 z-20 mt-10 rounded-2xl border border-line bg-paper p-4 text-night shadow-lift md:bottom-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">
            {t.wizard.selected(picked.length)}
            {picked.length > 0 && <span className="text-muted"> · {p.manualDays(travelDays, prefs.nights + 1)}{allowed !== Infinity && ` · ${p.passUse(travelDays, allowed)}`}</span>}
          </p>
          <Button variant="signal" disabled={!picked.length || !validDate} onClick={() => create(stops)}>
            {over ? p.createAnyway : t.wizard.create}
          </Button>
        </div>
        {(over || tooMany) && (
          <div className="mt-3 border-t border-line pt-3 text-sm" role="status">
            {over && <p className="text-signal">{p.overPass(travelDays, allowed)}</p>}
            {tooMany && <p className="text-signal">{p.tooManyPlaces(others.length, prefs.nights)}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {drops.map((id) => (
                <button key={id} type="button" onClick={() => setPicked((x) => x.filter((y) => y !== id))} className="rounded-full border border-line px-3 py-1 text-xs hover:border-sand">{p.dropPlace(destinationById[id]?.name[locale] ?? id)}</button>
              ))}
              {fitting && <button type="button" onClick={() => set("passId", fitting.id)} className="rounded-full border border-line px-3 py-1 text-xs hover:border-sand">{p.switchPass(passName(fitting))}</button>}
            </div>
          </div>
        )}
      </div>
    );
  }

  function GeoSummary() {
    const eff = effectiveCountries(geo);
    return (
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-sand">{p.yourChoice}</span>
        <span className="text-ink">{eff.length ? [...geo.regions.map((r) => regionById[r].name[locale]), ...geo.countries.map((c) => countryNames[c][locale])].join(" · ") : p.allEurope}</span>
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
