"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowDown } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { Photo } from "@/components/ui/photo";
import { HeroSlideshow } from "./hero-slideshow";
import { LineDiagram } from "@/components/trips/line-diagram";
import { destinationById } from "@/features/destinations/data";
import { dCountry, dLine, dName } from "@/features/destinations/util";
import { buildRoute } from "@/features/trips/route";
import { sampleRoute } from "@/features/trips/sample";
import { themes } from "@/features/destinations/themes";
import { evaluate } from "@/features/rail/engine";
import type { Trip } from "@/features/trips/schema";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false });

const sampleTrip: Trip = {
  id: "sample",
  name: "",
  startDate: "2027-06-28",
  originId: sampleRoute.originId,
  budget: 0,
  currency: "SEK",
  preferences: [],
  stops: sampleRoute.stops.map((s, i) => ({ id: String(i), note: "", ...s })),
  isSample: true,
  trainDetails: [],
  pass: null,
  expenses: [],
  bookings: [],
  travellers: 1,
  savedRoutes: [],
  stays: [],
  activities: [],
  customPlaces: [],
  createdAt: "",
  updatedAt: "",
};

function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

const Kicker = ({ children, light }: { children: React.ReactNode; light?: boolean }) => (
  <p className={`meta mb-4 flex items-center gap-3 ${light ? "text-sand" : "text-signal"}`}>
    <span className="h-px w-8 bg-current" aria-hidden />
    {children}
  </p>
);

export function Landing() {
  const { t, locale } = useI18n();
  const route = useMemo(() => buildRoute(sampleTrip), []);
  const mapPoints = useMemo(() => route.map((p) => ({ lat: p.destination.lat, lon: p.destination.lon, label: dName(p.destination, locale) })), [route, locale]);
  const [active, setActive] = useState(0);
  const sampleLegs = useMemo(() => evaluate(route.map((p) => p.destination.id)).legs.map((l) => ({ coords: l.geometry, kind: l.status })), [route]);
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.index))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    chapterRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const spread = ["cinqueterre", "lauterbrunnen", "porto", "hallstatt", "split"].map((id) => destinationById[id]);

  return (
    <>
      {/* 1 · Cover */}
      <section className="relative h-[100svh] min-h-[560px] overflow-hidden bg-night text-deep">
        <HeroSlideshow slides={t.slides.items} labels={{ pause: t.slides.pause, play: t.slides.play, show: t.slides.show, credit: t.photo.by, prev: t.slides.prev, next: t.slides.next }} />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-deep via-deep/60 to-deep/20 md:via-deep/35" aria-hidden />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-deep/50 to-transparent" aria-hidden />
        <div className="pointer-events-none relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-20 sm:px-8 md:pb-24 [&_a]:pointer-events-auto">
          <Reveal>
            <p className="meta mb-5 text-sand">{t.hero.kicker}</p>
            <h1 className="max-w-4xl font-serif text-[clamp(2.75rem,8vw,6.5rem)] leading-[0.95] tracking-tight">
              {t.hero.title.split(" ").slice(0, -2).join(" ")} <em className="italic text-sand">{t.hero.title.split(" ").slice(-2).join(" ")}</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80">{t.hero.body}</p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Link href="/app" className="group inline-flex items-center gap-2 rounded-full bg-rail px-6 py-3.5 font-medium text-white transition-colors hover:bg-[#a93a25]">
                {t.hero.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
              <a href="#route" className="inline-flex items-center gap-2 text-white/85 underline-offset-4 hover:underline">
                {t.hero.secondary} <ArrowDown className="size-4" aria-hidden />
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 2 · Departure board */}
      <section className="bg-night text-deep" aria-label={t.board.title}>
        <div className="mx-auto max-w-7xl px-4 pb-14 sm:px-8">
          <div className="border-t border-white/15 pt-6">
            <div className="meta grid grid-cols-[5rem_1fr_4rem] gap-4 pb-3 text-white/65 sm:grid-cols-[8rem_1fr_6rem]">
              <span>{t.board.depart}</span><span>{t.board.stop}</span><span className="text-right">{t.board.nights}</span>
            </div>
            <ul>
              {route.slice(1).map((p, i) => (
                <motion.li
                  key={p.destination.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: i * 0.06 }}
                  className="grid grid-cols-[5rem_1fr_4rem] items-baseline gap-4 border-t border-white/10 py-3 font-mono text-sm sm:grid-cols-[8rem_1fr_6rem] sm:text-base"
                >
                    <span className="text-sand">{formatDate(p.arrival, locale, { day: "2-digit", month: "short" })}</span>
                    <span className="truncate uppercase tracking-wider">{dName(p.destination, locale)} <span className="text-white/60">· {dCountry(p.destination, locale)}</span></span>
                    <span className="text-right text-white/80">{String(p.nights).padStart(2, "0")}</span>
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 3 · Window seat */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-24 sm:px-8 md:grid-cols-12 md:py-36">
        <Reveal className="md:col-span-5 md:col-start-1">
          <Photo id="window-landwasser" alt={t.window.caption} credit="below" creditLabel={t.photo.by} caption={t.window.caption} className="[&>div]:aspect-[4/5] [&>div]:rounded-sm" sizes="(max-width: 768px) 100vw, 40vw" />
        </Reveal>
        <Reveal className="md:col-span-6 md:col-start-7" delay={0.1}>
          <Kicker>{t.window.kicker}</Kicker>
          <h2 className="font-serif text-[clamp(2.25rem,5vw,4rem)] italic leading-[1.02] text-night">{t.window.title}</h2>
          <p className="mt-8 max-w-lg text-lg leading-relaxed text-ink/80 first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-6xl first-letter:leading-[0.85] first-letter:text-signal">
            {t.window.body}
          </p>
        </Reveal>
      </section>

      {/* 4 · Route story with sticky map */}
      <section id="route" className="scroll-mt-16 border-t border-line bg-paper">
        <div className="mx-auto max-w-7xl px-4 pt-20 sm:px-8">
          <Kicker>{t.story.kicker}</Kicker>
          <h2 className="max-w-3xl font-serif text-[clamp(2.25rem,5vw,4rem)] leading-[1.02] text-night">{t.story.title}</h2>
        </div>
        <div className="mx-auto mt-10 max-w-7xl md:grid md:grid-cols-2 md:gap-12 md:px-8">
          <div className="sticky top-16 z-10 h-[42svh] border-y border-line md:top-20 md:h-[calc(100svh-7rem)] md:border">
            <TripMap locale={locale} points={mapPoints} legGeometry={sampleLegs} focus={active} interactive={false} ariaLabel={t.story.mapLabel} approxLabel={t.story.approx} className="h-full w-full" />
          </div>
          <div className="px-4 md:px-0">
            {route.map((p, i) => (
              <article
                key={p.destination.id}
                ref={(el) => { chapterRefs.current[i] = el; }}
                data-index={i}
                className="flex min-h-[70svh] flex-col justify-center py-12 md:min-h-[85svh]"
              >
                <p className="meta text-signal">
                  {String(i).padStart(2, "0")} · {i === 0 ? t.story.origin : `${formatDate(p.arrival, locale, { day: "numeric", month: "long" })} · ${t.story.nights(p.nights)}`}
                </p>
                <h3 className="mt-3 font-serif text-5xl text-night md:text-6xl">{dName(p.destination, locale)}</h3>
                <p className="mt-3 max-w-md text-lg text-ink/80">{dLine(p.destination, locale)}</p>
                <Photo
                  id={p.destination.id}
                  alt={dName(p.destination, locale)}
                  credit="below"
                  creditLabel={t.photo.by}
                  className="mt-8 [&>div]:aspect-[3/2] [&>div]:rounded-sm"
                  sizes="(max-width: 768px) 100vw, 45vw"
                />
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5 · Destination spread */}
      <section id="destinations" className="mx-auto max-w-7xl scroll-mt-16 px-4 py-24 sm:px-8 md:py-32">
        <div className="grid gap-6 md:grid-cols-12">
          <Reveal className="md:col-span-5">
            <Kicker>{t.spread.kicker}</Kicker>
            <h2 className="font-serif text-[clamp(2.25rem,5vw,4rem)] leading-[1.02] text-night">{t.spread.title}</h2>
          </Reveal>
          <Reveal className="self-end md:col-span-5 md:col-start-8" delay={0.1}>
            <p className="text-lg text-ink/80">{t.spread.body}</p>
            <Link href="/app/discover" className="mt-5 inline-flex items-center gap-2 font-medium text-night underline decoration-signal decoration-2 underline-offset-4 hover:text-signal">
              {t.spread.cta} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Reveal>
        </div>
        <div className="mt-14 grid gap-x-6 gap-y-10 md:grid-cols-12">
          {spread.map((d, i) => {
            const layout = [
              "md:col-span-7 md:row-span-2 [&>figure>div]:aspect-[4/5]",
              "md:col-span-5 [&>figure>div]:aspect-[4/3]",
              "md:col-span-5 [&>figure>div]:aspect-[4/3]",
              "md:col-span-4 md:col-start-2 [&>figure>div]:aspect-[3/4]",
              "md:col-span-6 md:col-start-7 md:mt-24 [&>figure>div]:aspect-[16/10]",
            ][i];
            return (
              <Reveal key={d.id} className={layout} delay={(i % 2) * 0.08}>
                <Photo id={d.id} alt={dName(d, locale)} className="[&>div]:rounded-sm" sizes={i === 0 ? "(max-width: 768px) 100vw, 58vw" : "(max-width: 768px) 100vw, 42vw"} />
                <div className="mt-3 flex items-baseline justify-between gap-4">
                  <h3 className="font-serif text-2xl text-night">{dName(d, locale)}</h3>
                  <p className="meta text-muted">{dCountry(d, locale)}</p>
                </div>
                <p className="mt-1 max-w-md text-ink/75">{dLine(d, locale)}</p>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 5b · Curated journeys */}
      <section className="border-t border-line bg-paper">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-8 md:py-28">
          <Reveal className="max-w-2xl">
            <Kicker>{t.journeysHome.kicker}</Kicker>
            <h2 className="font-serif text-[clamp(2.25rem,5vw,4rem)] leading-[1.02] text-night">{t.journeysHome.title}</h2>
          </Reveal>
          <ul className="mt-12 grid gap-x-8 gap-y-12 md:grid-cols-3">
            {themes.slice(0, 3).map((th, i) => (
              <li key={th.id} className={i === 1 ? "md:mt-16" : ""}>
              <Reveal delay={i * 0.08}>
                <Link href="/app/discover" className="group block">
                  <Photo id={th.cover} alt={th.title[locale]} className="[&>div]:aspect-[4/5] [&>div]:rounded-sm" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 768px) 100vw, 33vw" />
                  <h3 className="mt-4 font-serif text-3xl text-night group-hover:text-signal">{th.title[locale]}</h3>
                  <p className="mt-2 text-ink/75">{th.intro[locale]}</p>
                </Link>
              </Reveal>
              </li>
            ))}
          </ul>
          <Link href="/app/discover" className="mt-12 inline-flex items-center gap-2 font-medium text-night underline decoration-signal decoration-2 underline-offset-4 hover:text-signal">
            {t.journeysHome.cta} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>

      {/* 6 · The product */}
      <section className="bg-mint/50">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-24 sm:px-8 md:grid-cols-12 md:py-32">
          <Reveal className="md:col-span-5">
            <Kicker>{t.product.kicker}</Kicker>
            <h2 className="font-serif text-[clamp(2.25rem,5vw,4rem)] leading-[1.02] text-night">{t.product.title}</h2>
            <p className="mt-6 text-lg text-ink/80">{t.product.body}</p>
            <ul className="mt-8 space-y-3 border-t border-night/15 pt-6">
              {t.product.points.map((pt, i) => (
                <li key={pt} className="flex gap-4 text-ink">
                  <span className="meta mt-1 text-signal">0{i + 1}</span>
                  {pt}
                </li>
              ))}
            </ul>
            <p className="mt-8 border-l-2 border-signal pl-4 text-sm text-ink/75">{t.product.honest}</p>
          </Reveal>
          <Reveal className="md:col-span-6 md:col-start-7" delay={0.1}>
            <div className="rounded-sm bg-paper p-6 shadow-lift sm:p-10">
              <p className="meta mb-6 text-muted">{t.board.title}</p>
              <LineDiagram points={route} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* 7 · Pricing ticket */}
      <section id="pricing" className="mx-auto max-w-7xl scroll-mt-16 px-4 py-24 sm:px-8 md:py-32">
        <Reveal className="mx-auto max-w-3xl">
          <div className="relative grid overflow-hidden rounded-xl bg-paper shadow-lift sm:grid-cols-[1fr_auto]">
            <div className="p-8 sm:p-10">
              <Kicker>{t.pricing.kicker}</Kicker>
              <h2 className="font-serif text-3xl leading-tight text-night sm:text-4xl">{t.pricing.title}</h2>
              <p className="mt-5 text-sm text-muted">{t.pricing.note}</p>
            </div>
            <div className="relative flex flex-col justify-center border-t-2 border-dashed border-line p-8 sm:border-l-2 sm:border-t-0 sm:p-10">
              <span className="absolute -left-3 -top-3 hidden size-6 rounded-full bg-bg sm:block" aria-hidden />
              <span className="absolute -bottom-3 -left-3 hidden size-6 rounded-full bg-bg sm:block" aria-hidden />
              <p className="font-serif text-6xl text-night">{t.pricing.price}</p>
              <p className="meta mt-2 text-muted">{t.pricing.per}</p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 8 · Closing image */}
      <section className="relative h-[80svh] min-h-[480px] overflow-hidden text-white">
        <Photo id="hero-lagobianco" alt="Lago Bianco, Bernina" sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} caption="Lago Bianco, Bernina" />
        <div className="absolute inset-0 bg-gradient-to-t from-deep/80 via-deep/20 to-transparent" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-16 sm:px-8">
          <Reveal>
            <h2 className="max-w-3xl font-serif text-[clamp(2.5rem,6vw,5rem)] leading-[0.98]">
              {t.window.title.split(".")[0]}.
            </h2>
            <Link href="/app" className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-medium text-night hover:bg-paper">
              {t.hero.cta} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
