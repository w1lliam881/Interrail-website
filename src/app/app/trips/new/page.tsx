"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft, ArrowRight, Building2, Castle, Check, Footprints, Gem, House, Landmark, Leaf, ListChecks, Minus, Mountain, Music, PiggyBank,
  Plus, Store, TrainFront, Trees, UtensilsCrossed, Wallet, Waves, Wand2, Zap,
} from "lucide-react";
import { formatCurrency, formatDate, useI18n } from "@/i18n/provider";
import { countryNames, destinationById, destinations, type Tag } from "@/features/destinations/data";
import { distributeNights, dropCandidates, suggestRoutes, type Pace, type PlanPrefs, type Priority, type Suggestion } from "@/features/route/candidates";
import { evaluate, optimiseOrder } from "@/features/rail/engine";
import { tripActions, uid } from "@/features/trips/store";
import { toast } from "@/features/ui/toast";
import { DestinationBrowser } from "@/components/trips/destination-picker";
import { PlacePicker } from "@/components/planner/place-picker";
import { WhereStep } from "@/components/planner/where-step";
import { passById, passOptions } from "@/features/pass/catalog";
import { maxStopsForPass } from "@/features/trips/journey";
import { dailyEstimate } from "@/features/trips/estimate";
import { homewardPlan } from "@/features/trips/homeward";
import { budgetLevels, homewardSchema } from "@/features/trips/schema";
import { usePassName } from "@/components/trips/pass-section";
import { effectiveCountries, regionById, type GeoSelection } from "@/features/geo/regions";
import { SuggestionCard, SuggestionMap } from "@/components/planner/suggestion-view";
import { cn } from "@/lib/utils";

/** Interests in the traveller's words, mapped onto the destination tags we actually have. */
const INTERESTS = [
  { id: "nature", tags: ["nature", "mountains"], icon: Trees }, { id: "cities", tags: ["city"], icon: Building2 }, { id: "culture", tags: ["culture"], icon: Landmark },
  { id: "food", tags: ["food"], icon: UtensilsCrossed }, { id: "beaches", tags: ["coast"], icon: Waves }, { id: "nightlife", tags: ["nightlife"], icon: Music },
  { id: "adventure", tags: ["mountains", "scenic"], icon: Mountain }, { id: "smallTowns", tags: [], icon: House }, { id: "architecture", tags: ["culture", "city"], icon: Castle },
  { id: "local", tags: ["food", "culture"], icon: Store }, { id: "scenic", tags: ["scenic"], icon: TrainFront },
] as const satisfies readonly { id: string; tags: readonly Tag[]; icon: unknown }[];
const PRIOS: Priority[] = ["lessTravel", "morePlaces", "fewerPlaces", "nature", "cities"];
const LEVEL_ICON = { budget: PiggyBank, normal: Wallet, comfort: Gem } as const;
const PACE_ICON = { slow: Leaf, balanced: Footprints, fast: Zap } as const;
const HOME_DEFAULTS = homewardSchema.parse({});

function defaultStart() {
  const d = new Date();
  d.setDate(d.getDate() + 60);
  return d.toISOString().slice(0, 10);
}

/** Takes nights away (largest stays first, never below one night) until the route fits `target` nights. */
function trimNights(stops: { destinationId: string; nights: number }[], target: number) {
  const out = stops.map((s) => ({ ...s }));
  let over = out.reduce((a, s) => a + s.nights, 0) - target;
  while (over > 0) {
    const big = out.reduce((m, s) => (s.nights > m.nights ? s : m), out[0]);
    if (!big || big.nights <= 1) break;
    big.nights--;
    over--;
  }
  return out;
}

export default function NewTripPage() {
  return (
    <Suspense>
      <Planner />
    </Suspense>
  );
}

const chip = (on: boolean) =>
  cn("inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors", on ? "border-forest bg-forest text-ivory" : "border-line bg-surface text-ink hover:border-forest/60");
const field = "mt-1.5 w-full rounded-full border border-line bg-surface px-4 py-3 text-night outline-none focus:border-forest";
const card = "rounded-lg border border-line bg-paper p-5 sm:p-6";

/** A − value + control; module level so its buttons keep focus while the value changes. */
function Counter({ value, min, max, onChange, label, name }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string; name: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-line bg-surface">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} className="grid size-10 place-items-center rounded-full text-ink hover:bg-paper disabled:opacity-40" aria-label={`${name}: −1`}><Minus className="size-4" aria-hidden /></button>
      <span className="min-w-[4.5rem] text-center text-sm text-night" aria-live="polite">{label}</span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className="grid size-10 place-items-center rounded-full text-ink hover:bg-paper disabled:opacity-40" aria-label={`${name}: +1`}><Plus className="size-4" aria-hidden /></button>
    </span>
  );
}

const STEPS = ["where", "when", "style", "review"] as const;
type Step = (typeof STEPS)[number];

/**
 * The planner in four steps: 1. where → 2. basics → 3. style → 4. review (route + summary) → the trip.
 * Every choice lives in this component's state, so going back never loses anything; defaults let you go straight through.
 */
function Planner() {
  const { t, locale } = useI18n();
  const p = t.planner;
  const f = p.flow;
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
    originId: qFrom && destinationById[qFrom] ? qFrom : "stockholm", nights: qNights >= 3 && qNights <= 30 ? Math.round(qNights) : 13, pace: "balanced", interests: [], countries: [],
    must: preset && destinationById[preset] ? [preset] : [], avoid: [], priorities: [], allowNearby: false,
    roundTrip: true, passId: params.get("pass") && passById[params.get("pass")!] ? params.get("pass")! : undefined,
  });
  const [travelMode, setTravelMode] = useState<"pass" | "tickets">("pass");
  const [budget, setBudget] = useState(params.get("budget")?.replace(/\D/g, "") ?? "");
  const [level, setLevel] = useState<(typeof budgetLevels)[number]>("normal");
  const qMethod = params.get("method");
  const [method, setMethod] = useState<"auto" | "manual">(qMethod === "manual" || qMethod === "auto" ? qMethod : preset ? "manual" : "auto");
  const [picks, setPicks] = useState<string[]>([]);
  const [selected, setSelected] = useState(0);
  const [picked, setPicked] = useState<string[]>(preset && destinationById[preset] ? [preset] : []);
  const pickInterest = (id: string) => {
    const next = picks.includes(id) ? picks.filter((x) => x !== id) : [...picks, id];
    setPicks(next);
    const tags = [...new Set(next.flatMap((x) => INTERESTS.find((i) => i.id === x)?.tags ?? []))] as Tag[];
    setPrefs((x) => ({ ...x, interests: tags, smallTowns: next.includes("smallTowns") }));
  };
  const set = <K extends keyof PlanPrefs>(k: K, v: PlanPrefs[K]) => setPrefs((x) => ({ ...x, [k]: v }));
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const origins = useMemo(() => [...destinations].sort((a, b) => a.country[locale].localeCompare(b.country[locale], locale) || a.name[locale].localeCompare(b.name[locale], locale)), [locale]);
  const ccs = useMemo(() => [...new Set(destinations.map((d) => d.cc))].sort((a, b) => countryNames[a][locale].localeCompare(countryNames[b][locale], locale)), [locale]);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(startDate);
  const hasGeo = geo.countries.length > 0 || geo.regions.length > 0;
  const currency = locale === "sv" ? "SEK" : "EUR";
  const endId = prefs.endId && prefs.endId !== prefs.originId ? prefs.endId : undefined;
  const roundTrip = prefs.roundTrip !== false && !endId;
  const full: PlanPrefs = { ...prefs, countries: geo.countries, regions: geo.regions };
  const key = JSON.stringify(full);
  const list = useMemo<Suggestion[]>(() => (step === "review" && method === "auto" ? suggestRoutes(JSON.parse(key)) : []), [key, step, method]);
  const go = (s: Step) => { setStep(s); if (typeof window !== "undefined") window.scrollTo({ top: 0 }); };
  const stepIndex = STEPS.indexOf(step);
  const passName = usePassName();
  const chosenPass = prefs.passId ? passById[prefs.passId] : null;
  const passHint = !chosenPass
    ? p.noPassHint
    : chosenPass.kind === "continuous"
      ? (prefs.nights + 1 > chosenPass.windowDays ? p.passTooShort(chosenPass.windowDays) : p.passContinuous)
      : prefs.nights + 1 > chosenPass.windowDays
        ? p.passTooShort(chosenPass.windowDays)
        : p.passFlexi(chosenPass.travelDays!, maxStopsForPass(chosenPass, roundTrip));
  const label = (s: Suggestion) => (s.regionId ? regionById[s.regionId].name[locale] : p.kinds[s.kind]);
  const nm = (id: string) => destinationById[id]?.name[locale] ?? id;
  const money = (n: number) => formatCurrency(n, currency, locale);
  const sampleCc = effectiveCountries(geo)[0] ?? "DE";

  /** Manual planning: we order the user's places into a sensible route – never removing anything. */
  const manualStops = useMemo(() => {
    const others = picked.filter((id) => id !== prefs.originId && id !== endId);
    const best = others.length ? optimiseOrder(prefs.originId, others, "balanced", roundTrip, endId).map((i) => others[i]) : [];
    // Keep the user's own order when it is (nearly) as good – a round trip is equally short in both directions.
    const cost = (ids: string[]) => { const m = evaluate([prefs.originId, ...ids, ...(endId ? [endId] : roundTrip ? [prefs.originId] : [])]).total; return m[0] + m[1]; };
    const ordered = others.length > 1 && cost(others) <= cost(best) * 1.05 ? others : best;
    return distributeNights([...ordered, ...(endId && ordered.length ? [endId] : [])], prefs.nights);
  }, [picked, prefs.originId, prefs.nights, endId, roundTrip]);
  const routeStops = method === "auto" ? list[selected]?.stops ?? [] : manualStops;

  /** The plan as it will be created: the journey home is planned too and fits inside the chosen length. */
  const plan = useMemo(() => {
    if (!routeStops.length) return null;
    const last = routeStops[routeStops.length - 1].destinationId;
    const home = roundTrip && last !== prefs.originId ? homewardPlan(last, prefs.originId, HOME_DEFAULTS) : null;
    const opt = home ? home.options.find((o) => o.kind === (home.recommended ?? "fastest")) ?? home.options[0] : null;
    const homeNights = opt ? opt.stops.reduce((a, s) => a + s.nights, 0) : 0;
    const main = trimNights(routeStops, Math.max(routeStops.length, prefs.nights - homeNights));
    const nights = main.reduce((a, s) => a + s.nights, 0) + homeNights;
    const travelDays = main.length + (opt ? opt.travelDays : 0);
    return { main, home, opt, nights, travelDays };
  }, [routeStops, roundTrip, prefs.originId, prefs.nights]);

  const create = () => {
    if (!plan) return;
    const last = destinationById[plan.main[plan.main.length - 1]?.destinationId];
    const trip = tripActions.create({
      name: name.trim() || (last ? p.autoName(nm(prefs.originId), last.name[locale]) : t.app.form.title),
      startDate, originId: prefs.originId, budget: Number(budget) || 0, currency,
      preferences: prefs.interests.filter((x) => ["city", "coast", "mountains", "culture", "food", "nightlife"].includes(x)) as never,
      travellers,
      planning: { roundTrip, travelMode, budgetLevel: level },
    });
    const alternatives = method === "auto" ? list.filter((_, i) => i !== selected) : [];
    tripActions.update(trip.id, {
      ...(prefs.passId && travelMode === "pass" ? { pass: { type: prefs.passId, validFrom: startDate, notes: "" } } : {}),
      stops: plan.main.map((s) => ({ id: uid(), destinationId: s.destinationId, nights: s.nights, note: "" })),
      savedRoutes: alternatives.map((a) => ({ id: uid(), name: label(a), createdAt: new Date().toISOString(), stops: a.stops })),
    });
    router.push(`/app/trips/${trip.id}`);
    if (alternatives.length) toast(p.savedAlternatives);
  };

  const canContinue = step === "when" ? validDate : step === "review" ? !!plan && validDate : true;
  const next = () => (step === "review" ? create() : go(STEPS[stepIndex + 1]));

  return (
    <div className="pb-28">
      {stepBar()}
      <AnimatePresence mode="wait">
        {step === "where" && (
          <motion.div key="where" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -16 }}>
            <WhereStep selection={geo} onChange={setGeo} focusCc={focusCc} setFocusCc={setFocusCc} />
          </motion.div>
        )}

        {step === "when" && (
          <motion.div key="when" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="mx-auto max-w-3xl px-4 py-8 sm:px-8 md:py-12">
            {geoSummary()}
            <h1 className="mt-3 font-serif text-4xl text-night sm:text-5xl">{p.whenTitle}</h1>
            <p className="mt-3 max-w-xl text-ink">{f.defaults}</p>
            <div className={cn(card, "mt-8 grid gap-6 sm:grid-cols-2")}>
              <label className="block text-sm font-medium text-night">{p.from}
                <select className={field} value={prefs.originId} onChange={(e) => set("originId", e.target.value)}>
                  {ccs.map((cc) => (
                    <optgroup key={cc} label={countryNames[cc][locale]}>
                      {origins.filter((d) => d.cc === cc).map((d) => <option key={d.id} value={d.id}>{d.name[locale]}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-night">{p.start}
                <input type="date" className={field} value={startDate} onChange={(e) => setStartDate(e.target.value)} aria-invalid={!validDate} />
              </label>
              <fieldset className="sm:col-span-2">
                <legend className="text-sm font-medium text-night">{p.length} <span className="font-normal text-muted">{p.lengthValue(prefs.nights + 1, prefs.nights)}</span></legend>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {[7, 10, 14, 21].map((d) => (
                    <button key={d} type="button" aria-pressed={prefs.nights + 1 === d} onClick={() => set("nights", d - 1)} className={chip(prefs.nights + 1 === d)}>{p.days(d)}</button>
                  ))}
                  <Counter value={prefs.nights + 1} min={3} max={60} onChange={(v) => set("nights", v - 1)} label={p.days(prefs.nights + 1)} name={p.length} />
                </div>
              </fieldset>
              <div className="text-sm font-medium text-night">{p.travellers}
                <div className="mt-1.5"><Counter value={travellers} min={1} max={20} onChange={setTravellers} label={String(travellers)} name={p.travellers} /></div>
              </div>
            </div>
            <details className={cn(card, "group mt-4")}>
              <summary className="cursor-pointer list-none font-medium text-night">
                <span className="inline-flex items-center gap-2"><Plus className="size-4 transition-transform group-open:rotate-45" aria-hidden /> {f.advanced}</span>
              </summary>
              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                <label className="block text-sm text-muted sm:col-span-2">{p.endsIn}
                  <select className={field} value={prefs.endId ?? ""} onChange={(e) => setPrefs((x) => ({ ...x, endId: e.target.value || undefined, roundTrip: !e.target.value }))}>
                    <option value="">{p.endsHome(nm(prefs.originId))}</option>
                    {ccs.map((cc) => (
                      <optgroup key={cc} label={countryNames[cc][locale]}>
                        {origins.filter((d) => d.cc === cc && d.id !== prefs.originId).map((d) => <option key={d.id} value={d.id}>{d.name[locale]}</option>)}
                      </optgroup>
                    ))}
                  </select>
                  <span className="mt-1.5 block text-xs text-muted">{prefs.endId ? p.endsHint : p.roundTripHint}</span>
                </label>
                <fieldset className="sm:col-span-2">
                  <legend className="text-sm text-muted">{p.travelMode}</legend>
                  <div className="mt-2 inline-flex flex-wrap rounded-full border border-line bg-surface p-1" role="group">
                    {(["pass", "tickets"] as const).map((m) => (
                      <button key={m} type="button" aria-pressed={travelMode === m} onClick={() => { setTravelMode(m); if (m === "tickets") set("passId", undefined); }}
                        className={cn("rounded-full px-4 py-2 text-sm transition-colors", travelMode === m ? "bg-forest text-ivory" : "text-ink hover:text-night")}>{p.modes[m]}</button>
                    ))}
                  </div>
                </fieldset>
                {travelMode === "pass" && (
                  <label className="block text-sm text-muted sm:col-span-2">{p.passLabel}
                    <select className={field} value={prefs.passId ?? ""} onChange={(e) => set("passId", e.target.value || undefined)}>
                      <option value="">{p.noPass}</option>
                      <optgroup label={t.pass.kinds.flexi}>{passOptions.filter((o) => o.kind === "flexi").map((o) => <option key={o.id} value={o.id}>{passName(o)}</option>)}</optgroup>
                      <optgroup label={t.pass.kinds.continuous}>{passOptions.filter((o) => o.kind === "continuous").map((o) => <option key={o.id} value={o.id}>{passName(o)}</option>)}</optgroup>
                    </select>
                    <span className="mt-1.5 block text-xs text-muted">{passHint}</span>
                  </label>
                )}
                <label className="block text-sm text-muted sm:col-span-2">{p.name}
                  <input className={field} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
                </label>
              </div>
            </details>
          </motion.div>
        )}

        {step === "style" && (
          <motion.div key="style" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="mx-auto max-w-4xl px-4 py-8 sm:px-8 md:py-12">
            {geoSummary()}
            <h1 className="mt-3 font-serif text-4xl text-night sm:text-5xl">{p.styleTitle}</h1>
            <p className="mt-3 max-w-xl text-ink">{f.defaults}</p>

            <fieldset className="mt-8">
              <legend className="font-serif text-2xl text-night">{f.levelTitle}</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-3" role="radiogroup">
                {budgetLevels.map((lv) => {
                  const Icon = LEVEL_ICON[lv];
                  const on = level === lv;
                  return (
                    <button key={lv} type="button" role="radio" aria-checked={on} onClick={() => setLevel(lv)}
                      className={cn("relative rounded-lg border p-4 text-left transition-colors", on ? "border-forest bg-surface ring-1 ring-forest" : "border-line bg-paper hover:border-forest/50")}>
                      {on && <Check className="absolute right-3 top-3 size-4 text-leaf" aria-hidden />}
                      <span className={cn("grid size-10 place-items-center rounded-full", on ? "bg-forest text-ivory" : "bg-mint text-leaf")}><Icon className="size-5" aria-hidden /></span>
                      <span className="mt-3 block font-medium text-night">{t.budget.levels[lv]}</span>
                      <span className="block text-sm text-muted">{f.levelHints[lv]}</span>
                      <span className="mt-2 block text-xs text-ink">{f.perDay(money(dailyEstimate(sampleCc, lv, currency)))}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-muted">{f.perDayNote}</p>
            </fieldset>

            <fieldset className="mt-10">
              <legend className="font-serif text-2xl text-night">{f.paceTitle}</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-3" role="radiogroup">
                {(["slow", "balanced", "fast"] as Pace[]).map((k) => {
                  const Icon = PACE_ICON[k];
                  const on = prefs.pace === k;
                  return (
                    <button key={k} type="button" role="radio" aria-checked={on} onClick={() => set("pace", k)}
                      className={cn("flex items-center gap-3 rounded-lg border p-4 text-left transition-colors", on ? "border-forest bg-surface ring-1 ring-forest" : "border-line bg-paper hover:border-forest/50")}>
                      <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", on ? "bg-forest text-ivory" : "bg-mint text-leaf")}><Icon className="size-5" aria-hidden /></span>
                      <span><span className="block font-medium text-night">{p.paces[k]}</span><span className="text-sm text-muted">{p.paceHint[k]}</span></span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="mt-10">
              <legend className="font-serif text-2xl text-night">{p.interests}</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {INTERESTS.map((it) => {
                  const on = picks.includes(it.id);
                  const Icon = it.icon;
                  return <button key={it.id} type="button" aria-pressed={on} onClick={() => pickInterest(it.id)} className={chip(on)}><Icon className="size-4" aria-hidden />{p.interestLabels[it.id]}</button>;
                })}
              </div>
            </fieldset>

            <fieldset className="mt-10">
              <legend className="font-serif text-2xl text-night">{f.methodTitle}</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-2" role="radiogroup">
                {(["auto", "manual"] as const).map((m) => {
                  const Icon = m === "auto" ? Wand2 : ListChecks;
                  const on = method === m;
                  return (
                    <button key={m} type="button" role="radio" aria-checked={on} onClick={() => setMethod(m)}
                      className={cn("flex items-center gap-3 rounded-lg border p-4 text-left transition-colors", on ? "border-forest bg-surface ring-1 ring-forest" : "border-line bg-paper hover:border-forest/50")}>
                      <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", on ? "bg-forest text-ivory" : "bg-mint text-leaf")}><Icon className="size-5" aria-hidden /></span>
                      <span><span className="block font-medium text-night">{f.methods[m]}</span><span className="text-sm text-muted">{f.methodHints[m]}</span></span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <details className={cn(card, "group mt-8")}>
              <summary className="cursor-pointer list-none font-medium text-night">
                <span className="inline-flex items-center gap-2"><Plus className="size-4 transition-transform group-open:rotate-45" aria-hidden /> {f.advancedStyle}</span>
              </summary>
              <div className="mt-6 space-y-6">
                <label className="block text-sm text-muted">{p.budgetLabel(currency)}
                  <input inputMode="numeric" className={field} value={budget} onChange={(e) => setBudget(e.target.value.replace(/[^\d]/g, ""))} placeholder={p.budgetPh} />
                </label>
                <fieldset>
                  <legend className="text-sm text-muted">{p.priorities}</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {PRIOS.map((pr) => <button key={pr} type="button" aria-pressed={prefs.priorities.includes(pr)} onClick={() => set("priorities", toggle(prefs.priorities, pr))} className={chip(prefs.priorities.includes(pr))}>{p.prio[pr]}</button>)}
                  </div>
                </fieldset>
                {hasGeo && (
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="checkbox" checked={!!prefs.allowNearby} onChange={(e) => set("allowNearby", e.target.checked)} className="mt-1 size-4 accent-forest" />
                    <span><span className="block text-night">{p.nearby}</span><span className="text-sm text-muted">{p.nearbyHint}</span></span>
                  </label>
                )}
                <PlacePicker label={p.must} value={prefs.must} onChange={(v) => set("must", v)} exclude={[prefs.originId, ...prefs.avoid]} />
                <PlacePicker label={p.avoid} value={prefs.avoid} onChange={(v) => set("avoid", v)} exclude={[prefs.originId, ...prefs.must]} />
              </div>
            </details>
          </motion.div>
        )}

        {step === "review" && (
          <motion.div key="review" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="mx-auto max-w-[96rem] px-4 py-8 sm:px-8 md:py-10">
            <h1 className="font-serif text-4xl text-night sm:text-5xl">{method === "auto" ? f.reviewTitle : f.manualTitle}</h1>
            <p className="mt-3 max-w-2xl text-ink">{method === "auto" ? (hasGeo ? p.s2BodyGeo(list.length) : p.s2BodyOpen(list.length)) : t.wizard.step2Body}</p>
            <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_24rem] lg:items-start">
              <div className="min-w-0">
                {method === "auto" ? (
                  list.length === 0 ? <p className={card}>{p.none}</p> : (
                    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                      <div className="space-y-3">
                        {list.map((s, i) => (
                          <SuggestionCard key={s.id} s={s} originId={prefs.originId} selected={i === selected} onSelect={() => setSelected(i)} onChoose={() => document.getElementById("plan-summary")?.scrollIntoView({ behavior: "smooth", block: "start" })} title={label(s)} />
                        ))}
                      </div>
                      <div className="order-first h-64 overflow-hidden rounded-lg border border-line sm:h-[22rem] xl:sticky xl:top-24 xl:order-none xl:h-[32rem]">
                        {list[selected] && <SuggestionMap key={list[selected].id} originId={prefs.originId} s={list[selected]} />}
                      </div>
                    </div>
                  )
                ) : (
                  manualPicker()
                )}
              </div>
              {summary()}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Docked step bar: back and continue in the same place on every step, never covering the page */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 backdrop-blur lg:left-[17rem]" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:px-8">
          <button type="button" onClick={() => go(STEPS[Math.max(0, stepIndex - 1)])} disabled={stepIndex === 0}
            className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-night hover:bg-paper disabled:opacity-40">
            <ArrowLeft className="size-4" aria-hidden /> {f.back}
          </button>
          <div className="hidden flex-1 sm:block" aria-hidden>
            <p className="meta text-center text-muted">{f.stepOf(stepIndex + 1, STEPS.length)} · {f.steps[step]}</p>
            <div className="mx-auto mt-2 h-0.5 max-w-xs bg-line">
              <div className="h-full bg-forest transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${((stepIndex + 1) / STEPS.length) * 100}%` }} />
            </div>
          </div>
          <button type="button" onClick={next} disabled={!canContinue}
            className="ml-auto inline-flex h-11 items-center gap-2 rounded-full bg-forest px-6 text-sm font-medium text-ivory hover:bg-forest-dark disabled:opacity-40">
            {step === "review" ? f.create : f.continue} <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );

  function stepBar() {
    return (
      <nav aria-label={p.stepsLabel} className="mx-auto max-w-4xl px-4 pt-6 sm:px-8">
        <ol className="grid grid-cols-4">
          {STEPS.map((s, i) => {
            const done = i < stepIndex, current = i === stepIndex;
            return (
              <li key={s} className="relative flex flex-col items-center">
                {i > 0 && <span className={cn("absolute right-1/2 top-[11px] h-0.5 w-full", i <= stepIndex ? "bg-forest" : "bg-line-strong")} aria-hidden />}
                <button type="button" disabled={!done} onClick={() => done && go(s)} aria-current={current ? "step" : undefined}
                  className="group relative z-10 flex flex-col items-center gap-2 disabled:cursor-default">
                  <span className={cn("grid size-6 place-items-center rounded-full border-2 transition-colors", current ? "border-forest bg-forest text-ivory" : done ? "border-forest bg-bg text-leaf group-hover:bg-paper" : "border-line-strong bg-bg text-muted")}>
                    {done ? <Check className="size-3" strokeWidth={3} aria-hidden /> : <span className="size-1.5 rounded-full bg-current" aria-hidden />}
                  </span>
                  <span className={cn("font-mono text-[10px] uppercase tracking-[0.14em]", current ? "text-night" : done ? "text-ink" : "text-muted")}>
                    <span className="hidden sm:inline">{String(i + 1).padStart(2, "0")} · </span>{f.steps[s]}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    );
  }

  function manualPicker() {
    const others = picked.filter((id) => id !== prefs.originId && id !== endId);
    const travelDays = plan?.travelDays ?? 0;
    const allowed = chosenPass?.kind === "flexi" ? chosenPass.travelDays! : Infinity;
    const over = travelDays > allowed;
    const tooMany = others.length > prefs.nights;
    const drops = over ? dropCandidates(prefs.originId, others, roundTrip, Math.min(2, travelDays - allowed + 1)) : [];
    const fitting = over ? passOptions.find((o) => o.kind === "flexi" && o.travelDays! >= travelDays && o.windowDays >= prefs.nights + 1) : null;
    return (
      <>
        {(over || tooMany) && (
          <div className={cn(card, "mb-4 text-sm")} role="status">
            {over && <p className="text-signal">{p.overPass(travelDays, allowed)}</p>}
            {tooMany && <p className="text-signal">{p.tooManyPlaces(others.length, prefs.nights)}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {drops.map((id) => <button key={id} type="button" onClick={() => setPicked((x) => x.filter((y) => y !== id))} className="rounded-full border border-line px-3 py-1 text-xs hover:border-forest">{p.dropPlace(nm(id))}</button>)}
              {fitting && <button type="button" onClick={() => set("passId", fitting.id)} className="rounded-full border border-line px-3 py-1 text-xs hover:border-forest">{p.switchPass(passName(fitting))}</button>}
            </div>
          </div>
        )}
        <DestinationBrowser inRoute={new Set(picked)} onAdd={(id) => setPicked((x) => [...x, id])} onRemove={(id) => setPicked((x) => x.filter((y) => y !== id))} addedLabel={t.wizard.chosen} />
      </>
    );
  }

  function summary() {
    const eff = effectiveCountries(geo);
    const days = plan ? plan.nights + 1 : prefs.nights + 1;
    const via = plan?.opt?.stops.map((s) => nm(s.destinationId)).join(", ") ?? "";
    const rows: { k: keyof typeof f.rows; v: React.ReactNode; to?: Step; warn?: boolean }[] = [
      { k: "where", v: eff.length ? [...geo.regions.map((r) => regionById[r].name[locale]), ...geo.countries.map((c) => countryNames[c][locale])].join(" · ") : p.allEurope, to: "where" },
      { k: "trip", v: f.tripRow(nm(prefs.originId), validDate ? formatDate(startDate, locale, { day: "numeric", month: "short" }) : "–", prefs.nights + 1, travellers), to: "when" },
      { k: "style", v: f.styleRow(t.budget.levels[level], p.paces[prefs.pace].toLowerCase(), picks.length), to: "style" },
      { k: "route", v: plan ? [nm(prefs.originId), ...plan.main.map((s) => `${nm(s.destinationId)} (${s.nights})`)].join(" → ") : f.noPlaces },
      { k: "home", v: !roundTrip ? f.homeNone : plan?.opt ? f.homeRow(plan.opt.travelDays, via) : "–", warn: !!plan?.home && plan.home.recommended === null },
      { k: "total", v: plan ? (roundTrip ? f.totalRow(days, plan.travelDays) : f.totalOneWay(days, plan.travelDays)) : "–" },
    ];
    return (
      <aside id="plan-summary" className={cn(card, "scroll-mt-24 lg:sticky lg:top-24")} aria-labelledby="sum-h">
        <h2 id="sum-h" className="font-serif text-2xl text-night">{f.summary}</h2>
        <dl className="mt-4 divide-y divide-line">
          {rows.map((r) => (
            <div key={r.k} className="flex items-start gap-3 py-3">
              <div className="min-w-0 flex-1">
                <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted">{f.rows[r.k]}</dt>
                <dd className={cn("mt-0.5 text-sm text-night", r.warn && "text-signal")}>{r.v}{r.warn && <span className="block text-xs">{f.homeWarn}</span>}</dd>
              </div>
              {r.to && <button type="button" onClick={() => go(r.to!)} className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium text-leaf hover:bg-surface">{f.edit}</button>}
            </div>
          ))}
        </dl>
      </aside>
    );
  }

  function geoSummary() {
    const eff = effectiveCountries(geo);
    return (
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-sand">{p.yourChoice}</span>
        <span className="text-ink">{eff.length ? [...geo.regions.map((r) => regionById[r].name[locale]), ...geo.countries.map((c) => countryNames[c][locale])].join(" · ") : p.allEurope}</span>
        <button type="button" onClick={() => go("where")} className="text-muted underline decoration-line underline-offset-4 hover:text-night">{p.change}</button>
      </p>
    );
  }
}
