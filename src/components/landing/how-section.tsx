"use client";

import { BookOpen, Map as MapIcon, Route as RouteIcon, ShieldCheck, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { Kicker } from "@/components/ui/kicker";
import { Reveal } from "@/components/ui/reveal";

const ICONS = [RouteIcon, MapIcon, BookOpen, ShieldCheck];

/** 04 · How it works (the hero's "see how it works" lands here): three stations on one line, then why it beats ten tabs. */
export function HowSection() {
  const { t } = useI18n();
  const h = t.landing.how;

  return (
    <section id="how" className="scroll-mt-20 border-b border-line bg-paper" aria-labelledby="how-h">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-8 md:py-28">
        <Kicker no={4}>{h.kicker}</Kicker>
        <h2 id="how-h" className="mt-4 max-w-3xl font-serif text-[clamp(2.25rem,5vw,4rem)] leading-[1.02] text-night">{h.title}</h2>

        {/* The three steps as stations on a line: horizontal on wide screens, a vertical line on phones. */}
        <ol className="relative mt-14 grid gap-10 border-l border-line-strong pl-8 md:grid-cols-3 md:gap-8 md:border-l-0 md:border-t md:pl-0 md:pt-10">
          {h.steps.map((s, i) => (
            <li key={s.title} className="relative">
              <span className="absolute -left-[2.45rem] top-1 grid size-5 place-items-center rounded-full border-2 border-forest bg-paper md:-top-[3.15rem] md:left-0" aria-hidden>
                {i === 0 && <span className="size-2 rounded-full bg-forest" />}
              </span>
              <Reveal delay={0.08 * i}>
                <p className="meta text-signal">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-2 font-serif text-3xl text-night">{s.title}</h3>
                <p className="mt-2 max-w-sm text-ink">{s.body}</p>
              </Reveal>
            </li>
          ))}
        </ol>

        <div className="mt-24 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h3 className="font-serif text-3xl text-night md:text-4xl">{h.whyTitle}</h3>
            <p className="mt-4 text-lg text-ink">{h.whyBody}</p>
            <p className="meta mt-8 text-muted">{h.before}</p>
            <ul className="mt-3 space-y-2">
              {h.beforeItems.map((x) => (
                <li key={x} className="flex items-center gap-3 text-muted">
                  <X className="size-4 shrink-0" strokeWidth={1.6} aria-hidden />
                  <span className="line-through decoration-line-strong">{x}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <p className="meta text-signal">{h.after}</p>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {h.afterItems.map((f, i) => {
                const Icon = ICONS[i] ?? RouteIcon;
                return (
                  <li key={f.title} className="flex gap-4 py-5">
                    <Icon className="mt-0.5 size-5 shrink-0 text-leaf" strokeWidth={1.6} aria-hidden />
                    <div>
                      <p className="font-medium text-night">{f.title}</p>
                      <p className="mt-1 text-sm text-ink">{f.body}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-6 border-l-2 border-forest pl-4 text-sm text-ink">{h.honest}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
