"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { countryNames } from "@/features/destinations/data";
import { journeys, type JourneyStyle } from "@/features/journeys/journeys";
import { journeyFacts } from "@/components/journeys/use-journey";
import { Photo } from "@/components/ui/photo";
import { useHours } from "@/components/trips/route-insights";
import { cn } from "@/lib/utils";

const STYLES: JourneyStyle[] = ["coast", "culture", "nature", "cities", "food", "slow", "adventure", "firstTime"];

/** The example-journey library: a magazine spread, not a grid of identical cards. */
export default function JourneysPage() {
  const { t, locale } = useI18n();
  const j = t.journeys;
  const hours = useHours();
  const [style, setStyle] = useState<JourneyStyle | null>(null);
  const list = useMemo(() => journeys.map((x) => ({ x, f: journeyFacts(x) })).filter(({ x }) => !style || x.style.includes(style)), [style]);
  const [lead, ...rest] = list;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-8 md:pt-14">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-sand">{j.kicker}</p>
      <h1 className="mt-2 max-w-3xl font-serif text-5xl leading-[1.02] text-night md:text-7xl">{j.title}</h1>
      <p className="mt-5 max-w-2xl text-lg text-ink/80">{j.lead}</p>

      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label={j.filter}>
        <button onClick={() => setStyle(null)} aria-pressed={!style} className={cn("rounded-full border px-4 py-1.5 text-sm", !style ? "border-forest bg-forest text-ivory" : "border-line text-ink hover:border-sand")}>{j.all}</button>
        {STYLES.map((s) => (
          <button key={s} onClick={() => setStyle(style === s ? null : s)} aria-pressed={style === s} className={cn("rounded-full border px-4 py-1.5 text-sm", style === s ? "border-forest bg-forest text-ivory" : "border-line text-ink hover:border-sand")}>{j.styles[s]}</button>
        ))}
      </div>

      {lead && (
        <Link href={`/app/journeys/${lead.x.id}`} className="group mt-12 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <Photo id={lead.x.cover} alt={lead.x.title[locale]} credit="below" creditLabel={t.photo.by} className="[&>div]:aspect-[16/10] [&>div]:rounded-md" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 1024px) 100vw, 66vw" />
          </div>
          <div className="lg:col-span-4">
            <Meta f={lead.f} nightsLabel={j.nights(lead.f.nights)} />
            <h2 className="mt-3 font-serif text-4xl leading-tight text-night group-hover:text-signal md:text-5xl">{lead.x.title[locale]}</h2>
            <p className="mt-3 text-ink/80">{lead.x.intro[locale]}</p>
            <p className="mt-4 text-sm text-muted">{lead.x.stops.map((s) => s.id).length} {j.places} · {hours(lead.f.railMin[0], lead.f.railMin[1])} {j.onTrain}</p>
            <span className="mt-6 inline-flex items-center gap-2 font-medium text-night underline decoration-signal decoration-2 underline-offset-4">{j.open} <ArrowRight className="size-4" aria-hidden /></span>
          </div>
        </Link>
      )}

      <ul className="mt-20 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map(({ x, f }, i) => (
          <li key={x.id} className={cn(i % 5 === 3 && "lg:col-span-2")}>
            <Link href={`/app/journeys/${x.id}`} className="group block">
              <Photo id={x.cover} alt={x.title[locale]} className={cn("[&>div]:rounded-md", i % 5 === 3 ? "[&>div]:aspect-[16/9]" : "[&>div]:aspect-[4/3]")} imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" sizes="(max-width: 640px) 100vw, 33vw" />
              <div className="mt-4"><Meta f={f} nightsLabel={j.nights(f.nights)} /></div>
              <h2 className="mt-2 font-serif text-3xl leading-tight text-night group-hover:text-signal">{x.title[locale]}</h2>
              <p className="mt-2 line-clamp-3 text-ink/75">{x.intro[locale]}</p>
              <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">{x.style.map((s) => <span key={s}>#{j.styles[s]}</span>)}</p>
            </Link>
          </li>
        ))}
      </ul>
      {!list.length && <p className="mt-12 text-ink/80">{j.none}</p>}
    </div>
  );

  function Meta({ f, nightsLabel }: { f: ReturnType<typeof journeyFacts>; nightsLabel: string }) {
    return (
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-sand">
        {f.countries.map((c) => countryNames[c][locale]).join(" · ")} <span className="text-muted">— {nightsLabel}</span>
      </p>
    );
  }
}
