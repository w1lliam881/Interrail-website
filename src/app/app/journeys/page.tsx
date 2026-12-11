"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { formatCurrency, useI18n } from "@/i18n/provider";
import { countryNames } from "@/features/destinations/data";
import { journeys, type Journey, type JourneyStyle } from "@/features/journeys/journeys";
import { browseCurrency, journeyBudget, journeyFacts } from "@/components/journeys/use-journey";
import { JourneyNumbers, useAudience } from "@/components/journeys/journey-meta";
import { Photo } from "@/components/ui/photo";
import { Kicker } from "@/components/ui/kicker";
import { cn } from "@/lib/utils";

const STYLES: JourneyStyle[] = ["coast", "culture", "nature", "cities", "food", "slow", "adventure", "firstTime"];

/** The example-journey library: a magazine spread, not a grid of identical cards. */
export default function JourneysPage() {
  const { t, locale } = useI18n();
  const j = t.journeys;
  const [style, setStyle] = useState<JourneyStyle | null>(null);
  const list = useMemo(() => journeys.map((x) => ({ x, f: journeyFacts(x) })).filter(({ x }) => !style || x.style.includes(style)), [style]);
  const [lead, ...rest] = list;
  const chip = (on: boolean) => cn("rounded-full border px-4 py-1.5 text-sm transition-colors", on ? "border-forest bg-forest text-ivory" : "border-line text-ink hover:border-forest/50");

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-8 md:pt-14">
      <Kicker>{j.kicker}</Kicker>
      <h1 className="mt-4 max-w-3xl font-serif text-5xl leading-[1.02] text-night md:text-7xl">{j.title(journeys.length)}</h1>
      <p className="mt-5 max-w-2xl text-lg text-ink">{j.lead}</p>

      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label={j.filter}>
        <button onClick={() => setStyle(null)} aria-pressed={!style} className={chip(!style)}>{j.all}</button>
        {STYLES.map((s) => (
          <button key={s} onClick={() => setStyle(style === s ? null : s)} aria-pressed={style === s} className={chip(style === s)}>{j.styles[s]}</button>
        ))}
      </div>

      {lead && (
        <Link href={`/app/journeys/${lead.x.id}`} className="group mt-12 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <Photo id={lead.x.cover} alt={lead.x.title[locale]} credit="below" creditLabel={t.photo.by} className="[&>div]:aspect-[16/10] [&>div]:rounded-md" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 1024px) 100vw, 66vw" />
          </div>
          <div className="lg:col-span-4">
            <Card journey={lead.x} f={lead.f} lead />
            <span className="mt-6 inline-flex items-center gap-2 font-medium text-night underline decoration-signal decoration-2 underline-offset-4">{j.open} <ArrowRight className="size-4" aria-hidden /></span>
          </div>
        </Link>
      )}

      <ul className="mt-20 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map(({ x, f }, i) => (
          <li key={x.id} className={cn(i % 5 === 3 && "lg:col-span-2")}>
            <Link href={`/app/journeys/${x.id}`} className="group block">
              <Photo id={x.cover} alt={x.title[locale]} className={cn("[&>div]:rounded-md", i % 5 === 3 ? "[&>div]:aspect-[16/9]" : "[&>div]:aspect-[4/3]")} imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" sizes="(max-width: 640px) 100vw, 33vw" />
              <div className="mt-4"><Card journey={x} f={f} /></div>
            </Link>
          </li>
        ))}
      </ul>
      {!list.length && <p className="mt-12 text-ink">{j.none}</p>}
    </div>
  );
}

/** The text of a journey card: countries, title, intro, the numbers, who it suits and an estimated budget. */
function Card({ journey, f, lead }: { journey: Journey; f: ReturnType<typeof journeyFacts>; lead?: boolean }) {
  const { t, locale } = useI18n();
  const j = t.journeys;
  const audience = useAudience();
  const cur = browseCurrency(locale);
  return (
    <>
      <p className="meta text-sand">{f.countries.map((c) => countryNames[c][locale]).join(" · ")}</p>
      <h2 className={cn("mt-2 font-serif leading-tight text-night transition-colors group-hover:text-signal", lead ? "text-4xl md:text-5xl" : "text-3xl")}>{journey.title[locale]}</h2>
      <p className={cn("mt-3 text-ink", !lead && "line-clamp-3")}>{journey.intro[locale]}</p>
      <JourneyNumbers journey={journey} f={f} className="mt-4 border-t border-line pt-3" />
      <p className="mt-2 text-sm text-ink">{audience(journey.style)}</p>
      <p className="mt-1 text-xs text-muted">{j.cardBudget(formatCurrency(journeyBudget(journey, "normal", cur), cur, locale))}</p>
    </>
  );
}
