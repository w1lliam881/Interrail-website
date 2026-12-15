"use client";

import { Check } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { Kicker } from "@/components/ui/kicker";
import { Reveal } from "@/components/ui/reveal";

/** 06 · What is free and what may cost later – stated plainly. Payment is not switched on; the copy says so. */
export function PricingSection() {
  const { t } = useI18n();
  const p = t.landing.pricing;
  return (
    <section id="pricing" className="scroll-mt-20 bg-bg" aria-labelledby="pricing-h">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-8 md:py-28 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <Kicker no={6}>{p.kicker}</Kicker>
          <h2 id="pricing-h" className="mt-4 font-serif text-[clamp(2.25rem,5vw,4rem)] leading-[1.02] text-night">{p.title}</h2>
          <p className="mt-4 text-lg text-ink">{p.body}</p>
          <ul className="mt-6 space-y-3">
            {p.freeItems.map((x) => (
              <li key={x} className="flex items-start gap-3 text-night">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-forest text-ivory"><Check className="size-3" strokeWidth={3} aria-hidden /></span>
                {x}
              </li>
            ))}
          </ul>
        </div>

        {/* A ticket: what may come later, torn off along the perforation. */}
        <Reveal className="lg:col-span-6 lg:col-start-7">
          <div className="relative grid overflow-hidden rounded-lg border border-line bg-paper text-night sm:grid-cols-[1fr_auto]">
            <div className="p-7 sm:p-8">
              <p className="meta text-signal">{p.later}</p>
              <h3 className="mt-3 font-serif text-2xl leading-snug sm:text-3xl">{p.laterTitle}</h3>
              <p className="mt-4 text-sm text-muted">{p.note}</p>
            </div>
            <div className="relative flex flex-col justify-center border-t-2 border-dashed border-line-strong p-7 sm:border-l-2 sm:border-t-0 sm:p-8">
              <span className="absolute -left-3 -top-3 hidden size-6 rounded-full border border-line bg-bg sm:block" aria-hidden />
              <span className="absolute -bottom-3 -left-3 hidden size-6 rounded-full border border-line bg-bg sm:block" aria-hidden />
              <p className="font-serif text-5xl">{p.price}</p>
              <p className="meta mt-2 text-muted">{p.per}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
