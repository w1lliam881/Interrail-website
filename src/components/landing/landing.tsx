"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowDown, BookOpen, Map as MapIcon, Route as RouteIcon, Search, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { destinations, destinationById } from "@/features/destinations/data";
import { formatDate, useI18n } from "@/i18n/provider";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { HeroSlideshow } from "./hero-slideshow";
import { LineDiagram } from "@/components/trips/line-diagram";

import { dCountry, dLine, dName } from "@/features/destinations/util";
import { buildRoute } from "@/features/trips/route";
import { sampleRoute } from "@/features/trips/sample";
import { themes } from "@/features/destinations/themes";
import { passOptions } from "@/features/pass/catalog";
import { usePassName } from "@/components/trips/pass-section";
import { evaluate } from "@/features/rail/engine";
import type { Trip } from "@/features/trips/schema";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false });

const sampleTrip: Trip = {
  planning: { roundTrip: false, budgetLevel: "normal", costs: {}, reservationCost: null, passPrice: null, passPurchased: false, travelMode: "pass" },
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
  <p className={`meta mb-4 flex items-center gap-3 ${light ? "text-[#eadfcb]" : "text-signal"}`}>
    <span className="h-px w-8 bg-current" aria-hidden />
    {children}
  </p>
);

export function Landing() {
  const { t, locale } = useI18n();
  const h = t.home2;
  const router = useRouter();
  const route = useMemo(() => buildRoute(sampleTrip), []);
  const mapPoints = useMemo(() => route.map((p) => ({ lat: p.destination.lat, lon: p.destination.lon, label: dName(p.destination, locale) })), [route, locale]);
  const [active, setActive] = useState(0);
  const sampleLegs = useMemo(() => evaluate(route.map((p) => p.destination.id)).legs.map((l) => ({ coords: l.geometry, kind: l.status })), [route]);
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("stockholm");
  const [days, setDays] = useState(14);
  const [pass, setPass] = useState("");
  const passName = usePassName();
  const [travellers, setTravellers] = useState(2);
  const origins = useMemo(() => [...destinations].sort((a, b) => a.name[locale].localeCompare(b.name[locale], locale)), [locale]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.index))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    chapterRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const words = t.hero.title.split(" ");
  const field = "w-full rounded-md border border-[#d8c6aa] bg-transparent px-3 py-2.5 text-[#0b1f2d] outline-none focus:border-[#0b1f2d]";

  return (
    <>
      {/* 1 · Cover */}
      <section className="relative h-[100svh] min-h-[620px] overflow-hidden bg-deep text-white">
        <HeroSlideshow slides={t.slides.items} labels={{ pause: t.slides.pause, play: t.slides.play, show: t.slides.show, credit: t.photo.by, prev: t.slides.prev, next: t.slides.next }} />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(11_31_45/0.88)_0%,rgb(11_31_45/0.45)_45%,rgb(11_31_45/0)_75%)]" aria-hidden />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-deep to-transparent" aria-hidden />
        <div className="pointer-events-none relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-28 pt-24 sm:px-8 md:justify-center md:pb-0 [&_a]:pointer-events-auto">
          <Reveal>
            <p className="meta mb-6 text-[#eadfcb]">{t.hero.kicker}</p>
            <h1 className="max-w-3xl font-serif text-[clamp(2.6rem,7.5vw,6.25rem)] font-medium leading-[0.98] tracking-[-0.015em]">
              {words.slice(0, -1).join(" ")} <span className="text-[#e6a283]">{words[words.length - 1]}</span>
            </h1>
            <p className="mt-6 font-serif text-2xl text-white/90 sm:text-3xl">{t.hero.sub}</p>
            <p className="mt-4 hidden max-w-lg text-base leading-relaxed text-white/75 min-[380px]:block">{t.hero.body}</p>
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <Link href="/app/trips/new" className="group inline-flex items-center gap-2 rounded-full bg-rail px-7 py-3.5 font-medium text-white transition-colors hover:bg-forest-dark">
                {t.nav.start} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
              <a href="#route" className="inline-flex items-center gap-2 text-white/85 underline-offset-4 hover:underline">
                {t.hero.secondary} <ArrowDown className="size-4" aria-hidden />
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 2 · Discover / Map / Plan – the product at a glance */}
      <section className="border-b border-line bg-bg">
        <div className="mx-auto grid max-w-7xl gap-px overflow-hidden bg-line lg:grid-cols-12">
          <div className="bg-bg p-6 sm:p-8 lg:col-span-5">
            <h2 className="font-serif text-3xl text-night">{h.discoverTitle}</h2>
            <p className="mt-1 text-sm text-muted">{h.discoverSub}</p>
            <form
              className="relative mt-5"
              onSubmit={(e) => {
                e.preventDefault();
                const n = q.trim().toLocaleLowerCase(locale);
                const hit = destinations.find((d) => d.name[locale].toLocaleLowerCase(locale).startsWith(n));
                router.push(hit ? `/app/discover/${hit.id}` : "/app/discover#all-h");
              }}
            >
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={h.discoverSearch} aria-label={h.discoverSearch} className="w-full rounded-full border border-line bg-paper py-3 pl-11 pr-4 text-night outline-none placeholder:text-muted focus:border-night" />
            </form>
            <ul className="mt-5 grid grid-cols-3 gap-3">
              {["paris", "cinqueterre", "vienna"].map((id) => destinationById[id]).filter(Boolean).map((d) => (
                <li key={d.id}>
                  <Link href={`/app/discover/${d.id}`} className="group relative block overflow-hidden rounded-md">
                    <Photo id={d.id} alt={dName(d, locale)} className="[&>div]:aspect-[3/4]" imgClassName="transition-transform duration-700 group-hover:scale-105" sizes="180px" />
                    <span className="absolute inset-0 bg-gradient-to-t from-deep/90 via-transparent" aria-hidden />
                    <span className="absolute bottom-2 left-2.5 right-2"><span className="block font-serif text-base leading-tight text-white">{dName(d, locale)}</span><span className="text-[11px] text-white/70">{dCountry(d, locale)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/app/discover" className="mt-5 inline-flex items-center gap-1.5 text-sm text-signal hover:text-night">{h.discoverAll} <ArrowRight className="size-3.5" aria-hidden /></Link>
          </div>
          <div className="relative min-h-[360px] bg-bg lg:col-span-4">
            <TripMap locale={locale} points={mapPoints} legGeometry={sampleLegs} interactive={false} ariaLabel={t.home2.mapTitle} className="absolute inset-0" />
            <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
              <p className="max-w-[14rem] rounded-md bg-paper/85 p-3 text-xs text-ink backdrop-blur"><span className="block font-serif text-lg text-night">{h.mapTitle}</span>{h.mapSub}</p>
              <Link href="/app/map" className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-sm font-medium text-ivory hover:bg-forest-dark">{h.mapCta}</Link>
            </div>
          </div>
          <div className="bg-ivory p-6 text-[#0b1f2d] sm:p-8 lg:col-span-3">
            <h2 className="font-serif text-3xl">{h.planTitle}</h2>
            <p className="mt-1 text-sm text-[#4a5560]">{h.planSub}</p>
            <form
              className="mt-5 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                router.push(`/app/trips/new?${new URLSearchParams({ from, nights: String(days - 1), travellers: String(travellers), ...(pass ? { pass } : {}) })}`);
              }}
            >
              <label className="block text-xs text-[#4a5560]">{h.from}
                <select value={from} onChange={(e) => setFrom(e.target.value)} className={`${field} mt-1 [&>option]:bg-white [&>option]:text-[#0b1f2d]`}>
                  {origins.map((d) => <option key={d.id} value={d.id}>{d.name[locale]}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs text-[#4a5560]">{h.days}<input type="number" min={4} max={31} value={days} onChange={(e) => setDays(Math.min(31, Math.max(4, Number(e.target.value) || 4)))} className={`${field} mt-1 [color-scheme:light]`} /></label>
                <label className="block text-xs text-[#4a5560]">{h.travellers}<input type="number" min={1} max={20} value={travellers} onChange={(e) => setTravellers(Math.min(20, Math.max(1, Number(e.target.value) || 1)))} className={`${field} mt-1 [color-scheme:light]`} /></label>
              </div>
              <label className="block text-xs text-[#4a5560]">{h.pass}
                <select value={pass} onChange={(e) => setPass(e.target.value)} className={`${field} mt-1 [&>option]:bg-white [&>option]:text-[#0b1f2d]`}>
                  <option value="">{h.noPass}</option>
                  {passOptions.map((o) => <option key={o.id} value={o.id}>{passName(o)}</option>)}
                </select>
              </label>
              <button type="submit" className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-rail py-3 font-medium text-white hover:bg-forest-dark">{h.find} <ArrowRight className="size-4" aria-hidden /></button>
            </form>
            <p className="mt-5 text-xs text-[#4a5560]">{h.popular}</p>
            <ul className="mt-2 grid grid-cols-3 gap-2">
              {themes.slice(0, 3).map((th) => (
                <li key={th.id}><Link href={`/app/journeys/${th.id}`} aria-label={th.title[locale]} className="block overflow-hidden rounded"><Photo id={th.cover} alt="" className="[&>div]:aspect-[4/3]" sizes="90px" /></Link></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 3 · Departure board */}
      <section className="bg-deep text-white" aria-label={t.board.title}>
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-8">
          <p className="meta mb-4 text-[#eadfcb]">{t.board.title}</p>
          <div className="meta grid grid-cols-[5rem_1fr_4rem] gap-4 border-t border-white/15 pb-3 pt-4 text-white/65 sm:grid-cols-[8rem_1fr_6rem]">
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
                <span className="text-[#eadfcb]">{formatDate(p.arrival, locale, { day: "2-digit", month: "short" })}</span>
                <span className="truncate uppercase tracking-wider">{dName(p.destination, locale)} <span className="text-white/60">· {dCountry(p.destination, locale)}</span></span>
                <span className="text-right text-white/80">{String(p.nights).padStart(2, "0")}</span>
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4 · Route story with sticky map */}
      <section id="route" className="scroll-mt-28 border-t border-line bg-paper">
        <div className="mx-auto max-w-7xl px-4 pt-20 sm:px-8">
          <Kicker>{t.story.kicker}</Kicker>
          <h2 className="max-w-3xl font-serif text-[clamp(2.25rem,5vw,4rem)] leading-[1.02] text-night">{t.story.title}</h2>
        </div>
        <div className="mx-auto mt-10 max-w-7xl md:grid md:grid-cols-2 md:gap-12 md:px-8">
          <div className="sticky top-16 z-10 h-[42svh] border-y border-line md:top-28 md:h-[calc(100svh-9rem)] md:rounded-md md:border">
            <TripMap locale={locale} points={mapPoints} legGeometry={sampleLegs} focus={active} interactive={false} ariaLabel={t.story.mapLabel} approxLabel={t.story.approx} className="h-full w-full md:rounded-md" />
          </div>
          <div className="px-4 md:px-0">
            {route.map((p, i) => (
              <article key={p.destination.id} ref={(el) => { chapterRefs.current[i] = el; }} data-index={i} className="flex min-h-[70svh] flex-col justify-center py-12 md:min-h-[85svh]">
                <p className="meta text-signal">
                  {String(i).padStart(2, "0")} · {i === 0 ? t.story.origin : `${formatDate(p.arrival, locale, { day: "numeric", month: "long" })} · ${t.story.nights(p.nights)}`}
                </p>
                <h3 className="mt-3 font-serif text-5xl text-night md:text-6xl">{dName(p.destination, locale)}</h3>
                {dLine(p.destination, locale) && <p className="mt-3 max-w-md text-lg text-ink">{dLine(p.destination, locale)}</p>}
                <Photo id={p.destination.id} alt={dName(p.destination, locale)} credit="below" creditLabel={t.photo.by} className="mt-8 [&>div]:aspect-[3/2] [&>div]:rounded-md" sizes="(max-width: 768px) 100vw, 45vw" />
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5 · Filmstrip of journeys */}
      <section className="border-t border-line bg-bg">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-24 sm:px-8 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <Kicker>{h.filmKicker}</Kicker>
            <h2 className="font-serif text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.04] text-night">{h.filmTitle}</h2>
            <p className="mt-5 text-ink">{h.filmBody}</p>
            <Link href="/app/journeys" className="mt-6 inline-flex items-center gap-1.5 text-signal hover:text-night">{h.filmCta} <ArrowRight className="size-4" aria-hidden /></Link>
          </Reveal>
          <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:col-span-8">
            {themes.slice(0, 10).map((th, i) => (
              <li key={th.id} className="w-40 shrink-0 snap-start sm:w-44">
                <Link href={`/app/journeys/${th.id}`} className="group block">
                  <Photo id={th.cover} alt="" className={cn("[&>div]:rounded-md", i % 2 ? "[&>div]:aspect-[9/16]" : "[&>div]:aspect-[9/15]")} imgClassName="transition-transform duration-700 group-hover:scale-105" sizes="176px" />
                  <p className="mt-2 font-serif text-base leading-snug text-night group-hover:text-signal">{th.title[locale]}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 6 · How it fits together */}
      <section className="border-t border-line bg-paper">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-24 sm:px-8 md:grid-cols-12">
          <Reveal className="md:col-span-5">
            <Kicker>{h.flowKicker}</Kicker>
            <h2 className="font-serif text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.04] text-night">{h.flowTitle}</h2>
            <ol className="relative mt-10 grid grid-cols-3 gap-4">
              <span className="absolute left-[8%] right-[8%] top-[9px] h-px bg-line" aria-hidden />
              {h.flow.map((s, i) => (
                <li key={s.id} className="relative">
                  <span className={cn("relative grid size-[18px] place-items-center rounded-full border-2", i === 0 ? "border-rail bg-rail" : "border-night bg-paper")} aria-hidden />
                  <p className="mt-3 font-serif text-xl text-night">{s.title}</p>
                  <p className="mt-1 text-sm text-ink">{s.body}</p>
                </li>
              ))}
            </ol>
            <p className="mt-10 border-l-2 border-rail pl-4 text-sm text-ink">{t.product.honest}</p>
          </Reveal>
          <Reveal className="md:col-span-6 md:col-start-7" delay={0.1}>
            <div className="rounded-lg border border-line bg-bg p-6 shadow-lift sm:p-10">
              <p className="meta mb-6 text-muted">{t.board.title}</p>
              <LineDiagram points={route} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* 7 · Features + pricing ticket */}
      <section id="pricing" className="scroll-mt-28 border-t border-line bg-bg">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-24 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="font-serif text-3xl text-night">{h.featuresTitle}</h2>
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {h.features.map((f, i) => {
                const Icon = [RouteIcon, MapIcon, BookOpen, ShieldCheck][i];
                return (
                  <li key={f.title} className="flex gap-4 py-5">
                    <Icon className="mt-0.5 size-5 shrink-0 text-signal" strokeWidth={1.6} aria-hidden />
                    <div><p className="font-medium text-night">{f.title}</p><p className="mt-1 text-sm text-ink">{f.body}</p></div>
                  </li>
                );
              })}
            </ul>
          </div>
          <Reveal className="lg:col-span-5 lg:col-start-8">
            <div className="relative grid overflow-hidden rounded-lg bg-ivory text-[#0b1f2d] shadow-lift sm:grid-cols-[1fr_auto]">
              <div className="p-8">
                <p className="meta text-[#a93a25]">{t.pricing.kicker}</p>
                <h3 className="mt-3 font-serif text-2xl leading-tight sm:text-3xl">{t.pricing.title}</h3>
                <p className="mt-4 text-sm text-[#4a5560]">{t.pricing.note}</p>
              </div>
              <div className="relative flex flex-col justify-center border-t-2 border-dashed border-[#d8c6aa] p-8 sm:border-l-2 sm:border-t-0">
                <span className="absolute -left-3 -top-3 hidden size-6 rounded-full bg-bg sm:block" aria-hidden />
                <span className="absolute -bottom-3 -left-3 hidden size-6 rounded-full bg-bg sm:block" aria-hidden />
                <p className="font-serif text-5xl">{t.pricing.price}</p>
                <p className="meta mt-2 text-[#4a5560]">{t.pricing.per}</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 8 · Closing image */}
      <section className="relative h-[80svh] min-h-[480px] overflow-hidden text-white">
        <Photo id="hero-lagobianco" alt="Lago Bianco, Bernina" sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} caption="Lago Bianco, Bernina" />
        <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/30 to-transparent" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-16 sm:px-8">
          <Reveal>
            <h2 className="max-w-3xl font-serif text-[clamp(2.5rem,6vw,5rem)] leading-[0.98]">{t.window.title}</h2>
            <Link href="/app/trips/new" className="mt-8 inline-flex items-center gap-2 rounded-full bg-rail px-7 py-3.5 font-medium text-white hover:bg-forest-dark">
              {t.nav.start} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
