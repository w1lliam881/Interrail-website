"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Info, Moon, Send, Sparkles, TrainFront } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { countryNames, destinationById, type Tag } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { buildSuggestion, suggestRoutes, type PlanPrefs, type Suggestion } from "@/features/route/candidates";
import { tripActions, uid } from "@/features/trips/store";
import { useHours } from "@/components/trips/route-insights";
import { useReasons, SuggestionMap } from "@/components/planner/suggestion-view";
import { StatusTag } from "@/components/ui/status-tag";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";

/**
 * DEMO of a future AI travel assistant. Nothing here calls an AI model or any paid service:
 * each example prompt maps to fixed planner preferences, and the answer is built by the same local,
 * rule-based route engine the planner uses. It shows how the conversation would look and feel.
 */
type Scenario = { id: string; prompt: { sv: string; en: string }; prefs: PlanPrefs };

const base: Omit<PlanPrefs, "originId" | "nights"> = { pace: "balanced", interests: [], countries: [], must: [], avoid: [], priorities: [] };
const scenarios: Scenario[] = [
  {
    id: "alps-coast",
    prompt: {
      sv: "Tre veckor från Stockholm i juli. Jag gillar berg och hav och vill helst inte sitta på tåget mer än fem timmar om dagen.",
      en: "Three weeks from Stockholm in July. I love mountains and the sea, and I'd rather not spend more than five hours a day on the train.",
    },
    prefs: { ...base, originId: "stockholm", nights: 20, interests: ["mountains", "coast"], priorities: ["lessTravel"] },
  },
  {
    id: "italy-food",
    prompt: {
      sv: "Två veckor med mat och kultur i Italien. Vi börjar i München och vill ha ett lugnt tempo.",
      en: "Two weeks of food and culture in Italy. We start in Munich and want a relaxed pace.",
    },
    prefs: { ...base, originId: "munich", nights: 13, pace: "slow", interests: ["food", "culture"], countries: ["IT"] },
  },
  {
    id: "budget-nature",
    prompt: {
      sv: "Tio nätter från Köpenhamn, så billigt som möjligt och mycket natur.",
      en: "Ten nights from Copenhagen, as cheap as possible and lots of nature.",
    },
    prefs: { ...base, originId: "copenhagen", nights: 10, interests: ["nature"], priorities: ["budget", "nature"] },
  },
];

type Msg =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; kind: "answer"; scenario: Scenario; s: Suggestion; alt?: Suggestion }
  | { id: string; role: "assistant"; kind: "followup"; scenario: Scenario; s: Suggestion; label: string };

export default function AssistantDemoPage() {
  const { t, locale } = useI18n();
  const a = t.assistant;
  const router = useRouter();
  const reduce = useReducedMotion();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" }); }, [msgs, typing, reduce]);

  const reply = (m: Msg) => {
    setTyping(true);
    timer.current = setTimeout(() => { setTyping(false); setMsgs((x) => [...x, m]); }, reduce ? 150 : 1100);
  };

  const ask = (sc: Scenario) => {
    if (typing) return;
    setMsgs((x) => [...x, { id: uid(), role: "user", text: sc.prompt[locale] }]);
    const list = suggestRoutes(sc.prefs);
    const s = list.find((x) => x.kind === "bestFit" || x.kind === "region") ?? list[0];
    if (!s) return;
    reply({ id: uid(), role: "assistant", kind: "answer", scenario: sc, s, alt: list.find((x) => x.kind === "slow") });
  };

  const follow = (sc: Scenario, kind: Suggestion["kind"], label: string) => {
    if (typing) return;
    setMsgs((x) => [...x, { id: uid(), role: "user", text: label }]);
    const prev = [...msgs].reverse().find((m) => m.role === "assistant" && m.scenario.id === sc.id) as Extract<Msg, { kind: "answer" }> | undefined;
    const region = prev?.s.regionId;
    const s = buildSuggestion(region ? { ...sc.prefs, regions: [region] } : sc.prefs, kind);
    if (s) reply({ id: uid(), role: "assistant", kind: "followup", scenario: sc, s, label });
  };

  const create = (sc: Scenario, s: Suggestion) => {
    const origin = destinationById[sc.prefs.originId];
    const last = destinationById[s.stops[s.stops.length - 1]?.destinationId];
    const start = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
    const trip = tripActions.create({
      name: last ? t.planner.autoName(origin.name[locale], last.name[locale]) : a.title,
      startDate: start, originId: origin.id, budget: 0, currency: locale === "sv" ? "SEK" : "EUR",
      preferences: sc.prefs.interests.filter((x) => ["city", "coast", "mountains", "culture", "food", "nightlife"].includes(x)) as never,
      travellers: 2,
    });
    tripActions.update(trip.id, { stops: s.stops.map((x) => ({ id: uid(), destinationId: x.destinationId, nights: x.nights, note: "" })) });
    router.push(`/app/trips/${trip.id}`);
  };

  const used = new Set(msgs.filter((m) => m.role === "assistant").map((m) => (m as { scenario: Scenario }).scenario.id));

  return (
    <div className="mx-auto max-w-4xl px-4 pb-40 pt-10 sm:px-8 md:pt-14">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-sand">{a.kicker}</p>
      <h1 className="mt-2 font-serif text-5xl leading-tight text-night md:text-6xl">{a.title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink/80">{a.lead}</p>

      <div role="note" className="mt-6 flex gap-3 rounded-md border border-sand/40 bg-paper p-4 text-sm text-ink/85">
        <Info className="mt-0.5 size-4 shrink-0 text-sand" aria-hidden />
        <p><strong className="font-medium text-night">{a.demoTitle}</strong> {a.demoBody}</p>
      </div>

      <div className="mt-10 space-y-6" aria-live="polite">
        {msgs.length === 0 && (
          <div className="flex gap-3">
            <Avatar />
            <div className="rounded-md rounded-tl-none border border-line bg-paper px-5 py-4 text-ink/90">{a.hello}</div>
          </div>
        )}
        {msgs.map((m) =>
          m.role === "user" ? (
            <motion.div key={m.id} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
              <p className="max-w-[85%] rounded-md rounded-tr-none bg-rail px-5 py-3 text-white">{m.text}</p>
            </motion.div>
          ) : (
            <motion.div key={m.id} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
              <Avatar />
              <Answer
                msg={m}
                onCreate={() => create(m.scenario, m.s)}
                onFollow={m.kind === "answer" ? (kind, label) => follow(m.scenario, kind, label) : undefined}
              />
            </motion.div>
          ),
        )}
        <AnimatePresence>
          {typing && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-3">
              <Avatar />
              <span className="flex gap-1 rounded-full border border-line bg-paper px-4 py-3" aria-label={a.typing}>
                {[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-pulse rounded-full bg-sand" style={{ animationDelay: `${i * 160}ms` }} />)}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={end} />
      </div>

      {/* Composer: example prompts + a disabled free-text field (the real assistant would understand free text). */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-line bg-deep/95 backdrop-blur md:bottom-0">
        <div className="mx-auto max-w-4xl px-4 py-3 sm:px-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">{a.try}</p>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {scenarios.map((sc) => (
              <button key={sc.id} onClick={() => ask(sc)} disabled={typing || used.has(sc.id)}
                className="shrink-0 rounded-full border border-line px-4 py-2 text-left text-sm text-ink/90 hover:border-sand hover:text-night disabled:opacity-40">
                {a.chips[sc.id as keyof typeof a.chips]}
              </button>
            ))}
          </div>
          <label className="mt-2 flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2.5 text-sm text-muted">
            <span className="sr-only">{a.inputLabel}</span>
            <input disabled placeholder={a.inputPlaceholder} className="min-w-0 flex-1 bg-transparent placeholder:text-muted disabled:cursor-not-allowed" />
            <Send className="size-4" aria-hidden />
          </label>
        </div>
      </div>
    </div>
  );
}

function Avatar() {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-rail text-white" aria-hidden>
      <Sparkles className="size-4" />
    </span>
  );
}

function Answer({ msg, onCreate, onFollow }: { msg: Extract<Msg, { role: "assistant" }>; onCreate: () => void; onFollow?: (kind: Suggestion["kind"], label: string) => void }) {
  const { t, locale } = useI18n();
  const a = t.assistant;
  const hours = useHours();
  const reasons = useReasons();
  const { s, scenario } = msg;
  const p = scenario.prefs;
  const [showMap, setShowMap] = useState(msg.kind === "answer");
  const reservations = s.metrics.legs.filter((l) => l.reservation === "required").length;
  const nights = s.metrics.legs.filter((l) => l.night).length;
  const understood = useMemo(() => [
    [a.from, dName(destinationById[p.originId], locale)],
    [a.nights, String(p.nights)],
    [a.pace, t.planner.paces[p.pace]],
    ...(p.interests.length ? [[a.interests, p.interests.map((x: Tag) => t.tags[x]).join(", ")]] : []),
    ...(p.countries.length ? [[a.countries, p.countries.map((c) => countryNames[c][locale]).join(", ")]] : []),
  ], [a, p, locale, t]);

  return (
    <div className="min-w-0 flex-1 rounded-md rounded-tl-none border border-line bg-paper p-5">
      {msg.kind === "answer" ? (
        <>
          <p className="text-ink/90">{a.intro}</p>
          <dl className="mt-3 flex flex-wrap gap-2">
            {understood.map(([k, v]) => (
              <div key={k} className="rounded-full border border-line px-3 py-1 text-xs"><dt className="inline text-muted">{k}: </dt><dd className="inline text-night">{v}</dd></div>
            ))}
          </dl>
        </>
      ) : (
        <p className="text-ink/90">{a.followIntro(t.planner.kinds[s.kind])}</p>
      )}

      <ol className="mt-5 border-l border-line pl-5">
        <li className="relative pb-3">
          <span className="absolute -left-[25px] top-1.5 size-2.5 rounded-full border-2 border-night bg-deep" aria-hidden />
          <p className="text-sm text-muted">{a.start} <span className="text-night">{dName(destinationById[p.originId], locale)}</span></p>
        </li>
        {s.stops.map((st, i) => {
          const d = destinationById[st.destinationId];
          const leg = s.metrics.legs[i];
          return (
            <li key={st.destinationId} className="relative pb-4">
              <span className="absolute -left-[25px] top-6 size-2.5 rounded-full bg-rail" aria-hidden />
              {leg && (
                <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                  <TrainFront className="size-3.5" aria-hidden />
                  {leg.status === "estimated" ? a.noRail : hours(leg.minutes[0], leg.minutes[1])}
                  {leg.night && <span className="inline-flex items-center gap-1 text-sand"><Moon className="size-3" aria-hidden />{a.nightTrain}</span>}
                  <StatusTag status={leg.status} />
                </p>
              )}
              <div className="mt-1.5 flex items-center gap-3">
                <Photo id={d.id} alt="" className="size-11 shrink-0 [&>div]:rounded-sm" sizes="44px" />
                <p><span className="font-serif text-xl text-night">{dName(d, locale)}</span> <span className="text-sm text-muted">· {t.story.nights(st.nights)}</span></p>
              </div>
            </li>
          );
        })}
      </ol>

      <ul className="mt-2 space-y-1 text-sm text-ink/80">
        {reasons(s).slice(0, 4).map((r) => <li key={r} className="flex gap-2"><span className="text-signal" aria-hidden>—</span>{r}</li>)}
        {reservations > 0 && <li className="flex gap-2"><span className="text-signal" aria-hidden>—</span>{t.engine.reservations(reservations)}</li>}
        {nights > 0 && <li className="flex gap-2"><span className="text-signal" aria-hidden>—</span>{a.nightNote(nights)}</li>}
      </ul>
      <p className="mt-3 text-xs text-muted">{a.disclaimer}</p>

      {showMap ? (
        <div className="mt-4 h-72 overflow-hidden rounded-md border border-line"><SuggestionMap originId={p.originId} s={s} /></div>
      ) : (
        <button onClick={() => setShowMap(true)} className="mt-4 text-sm text-night underline decoration-signal underline-offset-4">{a.showMap}</button>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <button onClick={onCreate} className={cn("inline-flex items-center gap-2 rounded-full bg-rail px-5 py-2.5 text-sm font-medium text-white hover:bg-[#a93a25]")}>
          {a.create} <ArrowRight className="size-4" aria-hidden />
        </button>
        {onFollow && (
          <>
            <button onClick={() => onFollow("slow", a.askSlower)} className="rounded-full border border-line px-4 py-2.5 text-sm text-ink/90 hover:border-sand">{a.askSlower}</button>
            <button onClick={() => onFollow("morePlaces", a.askMore)} className="rounded-full border border-line px-4 py-2.5 text-sm text-ink/90 hover:border-sand">{a.askMore}</button>
          </>
        )}
      </div>
    </div>
  );
}
