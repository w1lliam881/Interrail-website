"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { destinationById } from "@/features/destinations/data";
import { useI18n } from "@/i18n/provider";
import { interrailLink } from "@/features/links/external";
import { Photo } from "@/components/ui/photo";
import { Kicker } from "@/components/ui/kicker";
import { Reveal } from "@/components/ui/reveal";
import { LinkButton, buttonClass } from "@/components/ui/button";
import { HomeLine, Mistakes, NightBoard, PaceRules, PassCompare, ReservationBoard, TravelDays } from "@/components/guide/guide-parts";
import { Checklist } from "@/components/guide/checklist";
import { cn } from "@/lib/utils";

/** A guide chapter heading: the chapter number on a small platform sign, then the title. */
function SectionHead({ no, id, children }: { no: number; id: string; children: React.ReactNode }) {
  return (
    <>
      <span className="grid h-6 w-fit min-w-6 place-items-center rounded-xs border border-signal/50 px-1 font-mono text-xs tabular-nums text-signal" aria-hidden>{String(no).padStart(2, "0")}</span>
      <h2 id={id} className="mt-3 font-serif text-3xl text-night md:text-4xl">{children}</h2>
    </>
  );
}

const SOURCES = [interrailLink, { id: "seat61", label: "Seat61", url: "https://www.seat61.com" }];

export default function GuidePage() {
  const { t, locale } = useI18n();
  const g = t.guidePage;
  const byId = Object.fromEntries(g.sections.map((s) => [s.id, s])) as Record<string, (typeof g.sections)[number]>;
  // Reading order: the facts first, then what tends to go wrong, then a checklist to act on, then where to verify.
  const toc = [
    ...["pass", "reservations", "night", "home", "pace"].map((id) => ({ id, title: byId[id].title })),
    { id: "mistakes", title: g.mistakes.title },
    { id: "checklist", title: g.checklist.title },
    { id: "sources", title: byId.sources.title },
  ];
  const visuals: Record<string, React.ReactNode> = {
    pass: <><TravelDays /><PassCompare /></>,
    reservations: <ReservationBoard />,
    night: <NightBoard />,
    home: <HomeLine />,
    pace: <PaceRules />,
  };
  const next = (id: string) => g.next[id as keyof typeof g.next];

  // Highlight the section being read in the table of contents.
  const [active, setActive] = useState(toc[0].id);
  useEffect(() => {
    const els = toc.map((s) => document.getElementById(s.id)).filter((x): x is HTMLElement => !!x);
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (hit) setActive(hit.target.id);
    }, { rootMargin: "-20% 0px -70% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <header className="relative h-[60svh] min-h-[420px] overflow-hidden text-white">
        <Photo id="hero-lagobianco" alt="Lago Bianco, Bernina" priority sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} />
        <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/50 to-deep/20" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-14 sm:px-8">
          <Kicker tone="light">{g.kicker}</Kicker>
          <h1 className="mt-4 max-w-3xl font-serif text-[clamp(2.5rem,6vw,4.75rem)] leading-[1.02] text-white">{g.title}</h1>
        </div>
      </header>

      {/* Phones: the contents as a sticky row under the site header */}
      <nav aria-label={g.toc} className="sticky top-16 z-20 border-b border-line bg-bg/95 backdrop-blur md:hidden">
        <ol className="flex gap-1 overflow-x-auto px-4 py-2 font-mono text-xs uppercase tracking-[0.12em]">
          {toc.map((s, i) => (
            <li key={s.id} className="shrink-0">
              <a href={`#${s.id}`} aria-current={active === s.id ? "location" : undefined} className={cn("flex items-center gap-2 rounded-full px-3 py-2", active === s.id ? "bg-paper text-night" : "text-ink")}>
                <span className="text-signal">{String(i + 1).padStart(2, "0")}</span>{s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-8 md:grid-cols-12 md:py-16">
        <nav className="hidden md:col-span-3 md:block" aria-label={g.toc}>
          <div className="sticky top-24">
            <p className="meta text-muted">{g.toc}</p>
            <ol className="mt-4 border-l border-line text-sm">
              {toc.map((s, i) => {
                const on = active === s.id;
                return (
                  <li key={s.id}>
                    <a href={`#${s.id}`} aria-current={on ? "location" : undefined} className={cn("-ml-px flex gap-3 border-l-2 py-1.5 pl-4 transition-colors", on ? "border-forest text-night" : "border-transparent text-ink hover:text-night")}>
                      <span className={cn("font-mono text-xs leading-5", on ? "text-signal" : "text-muted")}>{String(i + 1).padStart(2, "0")}</span>{s.title}
                    </a>
                  </li>
                );
              })}
            </ol>
          </div>
        </nav>

        <div className="min-w-0 md:col-span-8 md:col-start-5">
          <p className="font-serif text-2xl italic leading-snug text-night md:text-3xl">{g.lead}</p>

          {toc.slice(0, 5).map((s, i) => (
            <section key={s.id} id={s.id} className="mt-14 scroll-mt-32 border-t border-line pt-8 md:scroll-mt-24" aria-labelledby={`${s.id}-h`}>
              <SectionHead no={i + 1} id={`${s.id}-h`}>{s.title}</SectionHead>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink md:text-xl md:leading-relaxed">{byId[s.id].body}</p>
              {visuals[s.id] && <Reveal>{visuals[s.id]}</Reveal>}
              {next(s.id) && (
                <Link href={next(s.id).href} className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-leaf hover:text-night">
                  {next(s.id).label} <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              )}
            </section>
          ))}

          <section id="mistakes" className="mt-14 scroll-mt-32 border-t border-line pt-8 md:scroll-mt-24" aria-labelledby="mistakes-h">
            <SectionHead no={6} id="mistakes-h">{g.mistakes.title}</SectionHead>
            <p className="mt-5 max-w-2xl text-lg text-ink">{g.mistakes.lead}</p>
            <Mistakes />
          </section>

          <section id="checklist" className="mt-14 scroll-mt-32 border-t border-line pt-8 md:scroll-mt-24" aria-labelledby="checklist-h">
            <SectionHead no={7} id="checklist-h">{g.checklist.title}</SectionHead>
            <p className="mt-5 max-w-2xl text-lg text-ink">{g.checklist.lead}</p>
            <Checklist />
          </section>

          <section id="sources" className="mt-14 scroll-mt-32 border-t border-line pt-8 md:scroll-mt-24" aria-labelledby="sources-h">
            <SectionHead no={8} id="sources-h">{byId.sources.title}</SectionHead>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink">{byId.sources.body}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              {SOURCES.map((l) => (
                <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>{l.label} <ExternalLink className="size-3.5" aria-hidden /></a>
              ))}
            </div>
          </section>

          {/* From reading to planning */}
          <section className="mt-16 rounded-lg border border-line bg-paper p-6 md:p-8">
            <h2 className="font-serif text-3xl text-night">{g.ctaTitle}</h2>
            <p className="mt-2 max-w-xl text-ink">{g.ctaBody}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <LinkButton href="/app/trips/new">{g.ctaPlan} <ArrowRight className="size-4" aria-hidden /></LinkButton>
              <LinkButton href="/app/journeys" variant="secondary">{g.ctaJourneys}</LinkButton>
            </div>
          </section>

          <section className="mt-12">
            <h2 className="font-serif text-2xl text-night">{g.popular}</h2>
            <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {["paris", "prague", "lisbon", "bergen"].map((id) => (
                <li key={id}>
                  <Link href={`/app/discover/${id}`} className="group block">
                    <Photo id={id} alt="" className="[&>div]:aspect-[4/3] [&>div]:rounded-sm" sizes="25vw" />
                    <p className="mt-2 font-serif text-lg text-night group-hover:text-signal">{destinationById[id].name[locale]}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
