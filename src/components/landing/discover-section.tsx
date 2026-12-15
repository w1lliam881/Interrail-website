"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { destinationById, destinations } from "@/features/destinations/data";
import { dCountry, dLine, dName } from "@/features/destinations/util";
import { Photo } from "@/components/ui/photo";
import { Kicker } from "@/components/ui/kicker";
import { cn } from "@/lib/utils";

type Cat = "mountains" | "coast" | "cities" | "rail";
const CATS: Cat[] = ["mountains", "coast", "cities", "rail"];

/** Hand-picked, photographed destinations per category (all carry the matching tag in our data). */
const PICKS: Record<Cat, string[]> = {
  mountains: ["lauterbrunnen", "hallstatt", "zermatt"],
  coast: ["cinqueterre", "lagos", "split"],
  cities: ["paris", "prague", "lisbon"],
  rail: ["flam", "st-moritz", "montreux"],
};

/** 01 · A taste of Discover: four moods, three large photographs each. The full library lives on /app/discover. */
export function DiscoverSection() {
  const { t, locale } = useI18n();
  const d = t.landing.discover;
  const reduce = useReducedMotion();
  const [cat, setCat] = useState<Cat>("mountains");
  const picks = PICKS[cat].map((id) => destinationById[id]).filter(Boolean);

  return (
    <section className="border-b border-line bg-bg" aria-labelledby="discover-h">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-8 md:py-28">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="min-w-0 lg:col-span-6">
            <Kicker no={1}>{d.kicker}</Kicker>
            <h2 id="discover-h" className="mt-4 font-serif text-[clamp(2.25rem,5vw,4rem)] leading-[1.02] text-night">{d.title}</h2>
            <p className="mt-4 max-w-lg text-lg text-ink">{d.body}</p>
          </div>
          <div className="min-w-0 lg:col-span-6 lg:justify-self-end">
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="tablist" aria-label={d.tabs}>
              {CATS.map((c) => (
                <button
                  key={c}
                  role="tab"
                  id={`cat-${c}`}
                  aria-selected={cat === c}
                  aria-controls="cat-panel"
                  onClick={() => setCat(c)}
                  className={cn("relative shrink-0 rounded-full border px-5 py-2.5 text-sm font-medium transition-colors", cat === c ? "border-forest text-ivory" : "border-line-strong text-ink hover:border-night hover:text-night")}
                >
                  {cat === c && <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-forest" transition={{ type: "spring", stiffness: 380, damping: 34 }} aria-hidden />}
                  <span className="relative">{d.cats[c]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div id="cat-panel" role="tabpanel" aria-labelledby={`cat-${cat}`} className="mt-10">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={cat} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
              <p className="mb-6 max-w-xl font-serif text-xl italic text-night">{d.intros[cat]}</p>
              <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:grid lg:h-[40rem] lg:grid-cols-12 lg:grid-rows-2 lg:overflow-visible lg:pb-0">
                {picks.map((dest, i) => (
                  <li key={dest.id} className={cn("w-[78vw] shrink-0 snap-start sm:w-[22rem] lg:w-auto", i === 0 ? "lg:col-span-7 lg:row-span-2" : "lg:col-span-5")}>
                    <Link href={`/app/discover/${dest.id}`} className="group relative block h-full overflow-hidden rounded-lg text-white">
                      <Photo
                        id={dest.id}
                        alt={dName(dest, locale)}
                        sizes={i === 0 ? "(max-width: 1024px) 80vw, 55vw" : "(max-width: 1024px) 80vw, 40vw"}
                        className="aspect-[4/5] h-full lg:aspect-auto"
                        imgClassName="transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
                      />
                      <span className="absolute inset-0 bg-gradient-to-t from-deep/85 via-deep/10 to-transparent" aria-hidden />
                      <span className="absolute inset-x-5 bottom-5 sm:inset-x-6 sm:bottom-6">
                        <span className="meta block text-cream">{dCountry(dest, locale)}</span>
                        <span className={cn("mt-1 flex items-center gap-2 font-serif leading-none", i === 0 ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl")}>
                          {dName(dest, locale)}
                          <ArrowUpRight className="size-6 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden />
                        </span>
                        {dLine(dest, locale) && <span className="mt-2 block max-w-md text-sm leading-snug text-white/85 sm:text-base">{dLine(dest, locale)}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>

        <Link href="/app/discover" className="group mt-8 inline-flex items-center gap-2 font-medium text-night underline decoration-signal decoration-2 underline-offset-[6px]">
          {d.all(destinations.length)} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
