"use client";

import { Fragment } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useI18n } from "@/i18n/provider";
import { Photo } from "@/components/ui/photo";
import { Kicker } from "@/components/ui/kicker";
import { LinkButton } from "@/components/ui/button";
import { photos } from "@/features/destinations/photos";
import { DiscoverSection } from "./discover-section";
import { PlanSection } from "./plan-section";
import { JourneysSection } from "./journeys-section";
import { HowSection } from "./how-section";
import { ExampleTrip } from "./example-trip";
import { PricingSection } from "./pricing-section";

const HERO_PHOTO = "hero-landwasser";

/**
 * The homepage: inspire first, then show how simple it is, then earn trust.
 * Hero → 01 Discover → 02 Plan → 03 Journeys → 04 How it works → 05 Sample trip → 06 Pricing.
 * Every section opens with a numbered station-sign kicker; each has one job and no repeated calls to action.
 */
export function Landing() {
  return (
    <>
      <Hero />
      <DiscoverSection />
      <PlanSection />
      <JourneysSection />
      <HowSection />
      <ExampleTrip />
      <PricingSection />
    </>
  );
}

function Hero() {
  const { t } = useI18n();
  const h = t.landing.hero;
  const reduce = useReducedMotion();
  const words = h.title.split(" ");
  const p = photos[HERO_PHOTO];
  const rise = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: "0.35em" }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay: 0.15 + i * 0.07, ease: [0.16, 1, 0.3, 1] as const } });

  return (
    <section className="relative h-[100svh] min-h-[640px] overflow-hidden bg-deep text-white">
      {/* One strong photograph; it settles slowly into place on first paint. */}
      <motion.div className="absolute inset-0" initial={reduce ? false : { scale: 1.06 }} animate={{ scale: 1 }} transition={{ duration: 2.6, ease: [0.16, 1, 0.3, 1] }}>
        <Photo id={HERO_PHOTO} alt={h.caption} priority sizes="100vw" className="absolute inset-0" imgClassName="object-[68%_50%] md:object-center" />
      </motion.div>
      {/* Scrims keep the type legible – darker at the bottom on phones, where the text sits. */}
      <div className="absolute inset-0 bg-gradient-to-t from-deep/90 via-deep/30 to-deep/10 md:bg-gradient-to-r md:from-deep/80 md:via-deep/30 md:to-transparent" aria-hidden />

      <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-36 pt-28 sm:px-8 sm:pb-28 md:justify-center md:pb-0">
        <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
          <Kicker tone="light">{h.kicker}</Kicker>
        </motion.div>
        <h1 className="mt-5 max-w-4xl font-serif text-[clamp(2.75rem,8vw,6.75rem)] font-medium leading-[0.96] tracking-[-0.018em]">
          {words.map((w, i) => (
            <Fragment key={i}>
              <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                <motion.span className={i === words.length - 1 ? "inline-block text-clay" : "inline-block"} {...rise(i)}>{w}</motion.span>
              </span>
              {i < words.length - 1 && " "}
            </Fragment>
          ))}
        </h1>
        <motion.p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90 sm:text-xl" {...(reduce ? {} : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay: 0.65 } })}>
          {h.lead}
        </motion.p>
        <motion.div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4" {...(reduce ? {} : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay: 0.8 } })}>
          <LinkButton href="/app/trips/new" size="lg" className="group">
            {h.primary} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </LinkButton>
          <a href="#how" className="group inline-flex items-center gap-2 text-white underline decoration-white/40 underline-offset-[6px] transition-colors hover:decoration-white">
            {h.secondary} <ArrowDown className="size-4 transition-transform group-hover:translate-y-0.5" aria-hidden />
          </a>
        </motion.div>
      </div>

      <p className="meta absolute bottom-4 right-4 max-w-[70vw] rounded-xs bg-deep/70 px-2.5 py-1.5 text-right text-cream sm:right-8">
        <span className="hidden sm:block">{h.caption}</span>
        {p && <span className="block text-cream/80">{t.photo.by}: {p.artist} · {p.license}</span>}
      </p>
    </section>
  );
}
