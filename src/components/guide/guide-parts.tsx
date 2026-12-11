"use client";

import { useState } from "react";
import { Check, Moon, Ticket, TrainFront, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { edges, type Edge } from "@/features/rail/network";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { passOptions } from "@/features/pass/catalog";
import { useHours } from "@/components/trips/route-insights";
import { StatusTag } from "@/components/ui/status-tag";
import { cn } from "@/lib/utils";

/*
 * Visual explainers for the travel guide. Everything shown here is derived from facts already stated in the guide
 * copy, from the pass catalogue (structure only, no prices) or from the curated rail network (typical values,
 * always labelled as indicative). Nothing in this file adds new facts.
 */

const TICKS = [0, 6, 12, 18, 24];

/** One calendar day as a bar from midnight to midnight, with train segments placed schematically (hours 0–24). */
function DayBar({ label, counts, segments, night }: { label: string; counts: boolean; segments: [number, number][]; night?: boolean }) {
  const { t } = useI18n();
  const d = t.guidePage.days;
  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="meta whitespace-nowrap text-muted">{label}</span>
        <span className={cn("meta whitespace-nowrap", counts ? "text-leaf" : "text-muted")}>{counts ? d.counts : d.free}</span>
      </div>
      <div className={cn("relative mt-2 h-9 rounded-sm border", counts ? "border-forest/60 bg-mint" : "border-dashed border-line-strong bg-surface")}>
        {segments.map(([a, b], i) => (
          <span
            key={i}
            className={cn("absolute inset-y-1.5 flex items-center justify-center rounded-xs", night ? "bg-deep" : "bg-forest")}
            style={{ left: `${(a / 24) * 100}%`, width: `${((b - a) / 24) * 100}%` }}
            aria-hidden
          >
            {night && <Moon className="size-3 text-cream" />}
          </span>
        ))}
      </div>
      <div className="relative mt-1 h-4 font-mono text-[10px] text-muted" aria-hidden>
        {TICKS.map((h) => (
          <span key={h} className={cn("absolute", h === 0 ? "left-0" : h === 24 ? "right-0" : "-translate-x-1/2")} style={h > 0 && h < 24 ? { left: `${(h / 24) * 100}%` } : undefined}>
            {String(h).padStart(2, "0")}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Two schematic examples of how a travel day is counted: several trains on one day, and a direct night train. */
export function TravelDays() {
  const { t } = useI18n();
  const d = t.guidePage.days;
  return (
    <figure className="mt-8 rounded-lg border border-line bg-paper p-5 sm:p-6">
      <figcaption>
        <h3 className="font-serif text-xl text-night">{d.title}</h3>
        <p className="mt-1 text-sm text-ink">{d.body}</p>
      </figcaption>
      <div className="mt-6 space-y-7">
        <div>
          <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm text-night">
            <span className="font-medium">{d.sameDay}</span>
            <span className="font-mono text-xs text-leaf">{d.sameDayResult}</span>
          </p>
          <div className="mt-3 flex gap-3">
            <DayBar label={d.day(1)} counts segments={[[8, 11], [14, 17.5]]} />
          </div>
        </div>
        <div>
          <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm text-night">
            <span className="font-medium">{d.night}</span>
            <span className="font-mono text-xs text-leaf">{d.nightResult}</span>
          </p>
          <div className="mt-3 flex items-end gap-3">
            <DayBar label={d.day(1)} counts={false} segments={[[20.5, 24]]} night />
            <DayBar label={d.day(2)} counts segments={[[0, 7.5]]} night />
          </div>
        </div>
      </div>
      <p className="sr-only">{`${d.sameDay} ${d.sameDayResult}. ${d.night} ${d.nightResult}.`}</p>
    </figure>
  );
}

/** Flexi vs continuous, as two tickets listing the pass variants from the catalogue. No prices. */
export function PassCompare() {
  const { t } = useI18n();
  const p = t.guidePage.passes;
  const kinds = [
    { kind: "flexi" as const, title: t.pass.kinds.flexi, fits: p.flexiFits, list: passOptions.filter((o) => o.kind === "flexi").map((o) => t.pass.flexi(o.travelDays!, o.months!)) },
    { kind: "continuous" as const, title: t.pass.kinds.continuous, fits: p.contFits, list: passOptions.filter((o) => o.kind === "continuous").map((o) => t.pass.cont({ days: o.days, months: o.months })) },
  ];
  return (
    <div className="mt-8">
      <h3 className="font-serif text-xl text-night">{p.title}</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {kinds.map((k) => (
          <article key={k.kind} className="overflow-hidden rounded-lg border border-line bg-surface">
            <div className="p-5">
              <h4 className="font-medium text-night">{k.title}</h4>
              <p className="mt-2 text-sm text-ink">{k.fits}</p>
            </div>
            <div className="mx-5 border-t-2 border-dashed border-line-strong/70" aria-hidden />
            <div className="p-5">
              <p className="meta text-muted">{p.variants}</p>
              <ul className="mt-2 space-y-1.5 font-mono text-xs text-night">
                {k.list.map((l) => <li key={l} className="flex gap-2"><span className="text-signal" aria-hidden>—</span>{l}</li>)}
              </ul>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">{p.note}</p>
    </div>
  );
}

const edgeOf = (a: string, b: string): Edge | undefined => edges.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));

/** Pairs picked for spread across countries; reservation status and times come from the network itself. */
const REQUIRED: [string, string][] = [["paris", "lyon"], ["florence", "rome"], ["barcelona", "seville"], ["amsterdam", "paris"], ["stockholm", "copenhagen"], ["lisbon", "porto"]];
const NOT_REQUIRED: [string, string][] = [["hamburg", "berlin"], ["munich", "salzburg"], ["prague", "vienna"], ["vienna", "budapest"], ["lucerne", "lauterbrunnen"], ["ljubljana", "zagreb"]];

/** A departure-board style list of example routes, with or without a required seat reservation. */
export function ReservationBoard() {
  const { t, locale } = useI18n();
  const b = t.guidePage.board;
  const hours = useHours();
  const name = (id: string) => dName(destinationById[id], locale);
  const group = (pairs: [string, string][], want: Edge["reservation"]) => pairs.map(([a, c]) => edgeOf(a, c)).filter((x): x is Edge => !!x && x.reservation === want);
  const cols = [
    { title: b.required, icon: <Ticket className="size-3.5" aria-hidden />, rows: group(REQUIRED, "required"), tone: "text-signal" },
    { title: b.no, icon: <TrainFront className="size-3.5" aria-hidden />, rows: group(NOT_REQUIRED, "no"), tone: "text-leaf" },
  ];
  return (
    <div className="mt-8 rounded-lg border border-line bg-paper p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-serif text-xl text-night">{b.title}</h3>
        <StatusTag status="indicative" />
      </div>
      <div className="mt-5 grid gap-6 md:grid-cols-2">
        {cols.map((c) => (
          <div key={c.title}>
            <p className={cn("meta flex items-center gap-1.5", c.tone)}>{c.icon}{c.title}</p>
            <table className="mt-2 w-full text-sm">
              <thead className="sr-only"><tr><th>{b.route}</th><th>{b.time}</th></tr></thead>
              <tbody>
                {c.rows.map((r) => (
                  <tr key={r.a + r.b} className="border-t border-line">
                    <td className="py-2 pr-3 text-night">{name(r.a)} – {name(r.b)}</td>
                    <td className="whitespace-nowrap py-2 text-right font-mono text-xs text-ink">{hours(r.minutes[0], r.minutes[1])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted">{b.note}</p>
    </div>
  );
}

/** Every corridor in the network where a night train is known to run (often seasonal) – names only, no times. */
export function NightBoard() {
  const { t, locale } = useI18n();
  const n = t.guidePage.nights;
  const [all, setAll] = useState(false);
  const name = (id: string) => dName(destinationById[id], locale);
  const rows = edges.filter((x) => x.night);
  const shown = all ? rows : rows.slice(0, 8);
  return (
    <div className="mt-8 rounded-lg bg-deep p-5 text-cream sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-serif text-xl text-ivory">{n.title}</h3>
      </div>
      <p className="mt-1 text-sm text-cream">{n.body}</p>
      <ul id="night-board" className="mt-4 grid gap-x-8 sm:grid-cols-2">
        {shown.map((r) => (
          <li key={r.a + r.b} className="flex items-center gap-3 border-t border-cream/20 py-2.5 text-sm text-ivory">
            <Moon className="size-3.5 shrink-0 text-clay" aria-hidden />
            <span className="min-w-0">{name(r.a)} – {name(r.b)}</span>
          </li>
        ))}
      </ul>
      {rows.length > 8 && (
        <button type="button" onClick={() => setAll(!all)} aria-expanded={all} aria-controls="night-board" className="mt-3 text-sm text-cream underline underline-offset-4 hover:text-ivory">
          {all ? n.less : n.more(rows.length)}
        </button>
      )}
    </div>
  );
}

/** Outbound and inbound journeys in the home country, as a line diagram. */
export function HomeLine() {
  const { t } = useI18n();
  const h = t.guidePage.home;
  const stops = [
    { label: h.out, note: h.included, home: true },
    { label: h.abroad, note: h.pass, home: false },
    { label: h.back, note: h.included, home: true },
  ];
  return (
    <figure className="mt-8">
      <figcaption className="meta text-muted">{h.label}</figcaption>
      <ol className="relative mt-4 grid grid-cols-3">
        <span className="absolute left-[16.6%] right-[16.6%] top-[7px] h-0.5 bg-forest/60" aria-hidden />
        {stops.map((s) => (
          <li key={s.label} className="relative flex flex-col items-center text-center">
            <span className={cn("size-4 rounded-full border-2 border-forest", s.home ? "bg-bg" : "bg-forest")} aria-hidden />
            <span className="mt-2 text-sm font-medium text-night">{s.label}</span>
            <span className={cn("font-mono text-xs", s.home ? "text-leaf" : "text-ink")}>{s.note}</span>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-sm text-ink">{h.other} {h.counts}</p>
    </figure>
  );
}

/** The pace rules of thumb as three large figures. */
export function PaceRules() {
  const { t } = useI18n();
  const p = t.guidePage.pace;
  const rows = [["2–3", p.nights], ["5–6", p.hours], ["+", p.rest]];
  return (
    <div className="mt-8">
      <p className="meta text-muted">{p.label}</p>
      <dl className="mt-3 grid grid-cols-3 divide-x divide-line border-y border-line">
        {rows.map(([n, l]) => (
          <div key={l} className="px-3 py-4 first:pl-0 sm:px-5">
            <dt className="sr-only">{l}</dt>
            <dd className="font-serif text-4xl text-night md:text-5xl">{n}</dd>
            <dd className="mt-1 text-xs text-ink sm:text-sm">{l}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Common mistakes, each paired with what to do instead. */
export function Mistakes() {
  const { t } = useI18n();
  const m = t.guidePage.mistakes;
  return (
    <ol className="mt-6 divide-y divide-line border-y border-line">
      {m.items.map((it, i) => (
        <li key={it.wrong} className="grid gap-2 py-5 sm:grid-cols-[3rem_1fr] sm:gap-4">
          <span className="font-mono text-xs text-signal">{String(i + 1).padStart(2, "0")}</span>
          <div>
            <p className="flex items-start gap-2 font-medium text-night"><X className="mt-0.5 size-4 shrink-0 text-signal" aria-label={m.wrong} />{it.wrong}</p>
            <p className="mt-1.5 flex items-start gap-2 text-ink"><Check className="mt-0.5 size-4 shrink-0 text-leaf" aria-label={m.right} />{it.right}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
