"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { countryNames, destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { journeyById, journeys, type Journey } from "@/features/journeys/journeys";
import { journeyFacts } from "@/components/journeys/use-journey";
import { useHours } from "@/components/trips/route-insights";
import { Photo } from "@/components/ui/photo";
import { Kicker } from "@/components/ui/kicker";
import { Reveal } from "@/components/ui/reveal";

const FEATURED = "alpine-grand-tour";
const MORE = ["mediterranean-escape", "slow-railway"];

/** 03 · Ready-made journeys as a magazine spread: one large feature and two smaller stories in different formats. */
export function JourneysSection() {
  const { t, locale } = useI18n();
  const j = t.landing.journeys;
  const lead = journeyById[FEATURED];
  const more = MORE.map((id) => journeyById[id]).filter(Boolean);

  return (
    <section className="border-b border-line bg-bg" aria-labelledby="journeys-h">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-8 md:py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Kicker no={3}>{j.kicker}</Kicker>
            <h2 id="journeys-h" className="mt-4 font-serif text-[clamp(2.25rem,5vw,4rem)] leading-[1.02] text-night">{j.title}</h2>
            <p className="mt-4 max-w-xl text-lg text-ink">{j.body}</p>
          </div>
          <Link href="/app/journeys" className="group inline-flex items-center gap-2 font-medium text-night underline decoration-signal decoration-2 underline-offset-[6px]">
            {j.all(journeys.length)} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-12">
          {lead && (
            <Reveal className="lg:col-span-7">
              <Link href={`/app/journeys/${lead.id}`} className="group block">
                <div className="relative">
                  <Photo id={lead.cover} alt={lead.title[locale]} className="aspect-[4/3] [&>div]:rounded-lg" imgClassName="transition-transform duration-[900ms] ease-out group-hover:scale-[1.03]" sizes="(max-width: 1024px) 100vw, 58vw" />
                  <span className="meta absolute left-4 top-4 rounded-xs bg-deep px-2.5 py-1.5 text-cream">{j.featured}</span>
                </div>
                <Facts journey={lead} className="mt-5" />
                <h3 className="mt-2 font-serif text-4xl leading-tight text-night transition-colors group-hover:text-signal md:text-5xl">{lead.title[locale]}</h3>
                <p className="mt-3 max-w-xl text-lg text-ink">{lead.intro[locale]}</p>
                <Route journey={lead} />
              </Link>
            </Reveal>
          )}
          <div className="grid content-start gap-10 lg:col-span-5">
            {more.map((x, i) => (
              <Reveal key={x.id} delay={0.1 * (i + 1)}>
                <Link href={`/app/journeys/${x.id}`} className="group grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-5 lg:block">
                  <Photo id={x.cover} alt={x.title[locale]} className={i === 0 ? "aspect-square lg:aspect-[16/10] [&>div]:rounded-md" : "aspect-square lg:aspect-[16/9] [&>div]:rounded-md"} imgClassName="transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]" sizes="(max-width: 1024px) 40vw, 36vw" />
                  <div className="lg:mt-4">
                    <Facts journey={x} />
                    <h3 className="mt-1.5 font-serif text-2xl leading-tight text-night transition-colors group-hover:text-signal sm:text-3xl">{x.title[locale]}</h3>
                    <p className="mt-2 line-clamp-3 text-ink">{x.intro[locale]}</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Facts({ journey, className }: { journey: Journey; className?: string }) {
  const { t } = useI18n();
  const j = t.landing.journeys;
  const f = journeyFacts(journey);
  return (
    <p className={`meta flex flex-wrap gap-x-3 gap-y-1 text-sand ${className ?? ""}`}>
      <span>{t.story.nights(f.nights)}</span>
      <span aria-hidden>·</span>
      <span>{j.stops(journey.stops.length)}</span>
      <span aria-hidden>·</span>
      <span>{j.countries(f.countries.length)}</span>
      <span aria-hidden>·</span>
      <span>{journey.style.map((s) => t.journeys.styles[s]).join(", ")}</span>
    </p>
  );
}

/** The featured route as a small line diagram: stations in order, with countries and indicative train time. */
function Route({ journey }: { journey: Journey }) {
  const { t, locale } = useI18n();
  const j = t.landing.journeys;
  const hours = useHours();
  const f = journeyFacts(journey);
  return (
    <div className="mt-6 border-t border-line pt-5">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm text-night">
        {journey.stops.map((s, i) => (
          <li key={s.id} className="flex items-center gap-2">
            <span className="size-2.5 rounded-full border-2 border-forest bg-bg" aria-hidden />
            <span>{dName(destinationById[s.id], locale)}</span>
            {i < journey.stops.length - 1 && <span className="h-px w-5 bg-line-strong" aria-hidden />}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-muted">
        {f.countries.map((c) => countryNames[c][locale]).join(" · ")} · {j.train(hours(f.railMin[0], f.railMin[1]))}
        {f.estimated > 0 && <span className="text-signal"> · {j.estimated(f.estimated)}</span>}
      </p>
    </div>
  );
}
