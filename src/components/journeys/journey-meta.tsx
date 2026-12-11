"use client";

import { useI18n } from "@/i18n/provider";
import type { Journey, JourneyStyle } from "@/features/journeys/journeys";
import { useHours } from "@/components/trips/route-insights";
import { cn } from "@/lib/utils";
import type { journeyFacts } from "./use-journey";

type Facts = ReturnType<typeof journeyFacts>;

/** "For you if you want the sea close by and travel for the food." – the journey's character as an audience line. */
export function useAudience() {
  const { t, locale } = useI18n();
  const list = new Intl.ListFormat(locale === "sv" ? "sv-SE" : "en-GB", { type: "conjunction" });
  return (styles: JourneyStyle[]) => t.journeys.forYou(list.format(styles.map((s) => t.journeys.audience[s])));
}

/** One mono line with the journey's numbers: nights · stops · countries · indicative train time. */
export function JourneyNumbers({ journey, f, className }: { journey: Journey; f: Facts; className?: string }) {
  const { t } = useI18n();
  const j = t.journeys;
  const hours = useHours();
  const bits = [j.nights(f.nights), j.stops(journey.stops.length), j.countries(f.countries.length), j.train(hours(f.railMin[0], f.railMin[1]))];
  return (
    <p className={cn("flex flex-wrap gap-x-2.5 gap-y-1 font-mono text-xs text-night", className)}>
      {bits.map((b, i) => (
        <span key={i} className="flex items-center gap-2.5 whitespace-nowrap">
          {b}
          {i < bits.length - 1 && <span className="text-line-strong" aria-hidden>·</span>}
        </span>
      ))}
    </p>
  );
}
