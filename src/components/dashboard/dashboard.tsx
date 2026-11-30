"use client";

import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { ArrowRight, Bot, CalendarDays, FilePlus2, Info, Plus, Receipt, TrainFront } from "lucide-react";
import { formatCurrency, formatDate, useI18n } from "@/i18n/provider";
import { sampleTrip, type ExpenseCategory } from "@/lib/sample-data";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { RouteSketch } from "@/components/route-sketch";

const categoryColor: Record<ExpenseCategory, string> = {
  transport: "bg-forest",
  accommodation: "bg-sage",
  food: "bg-sand",
  activities: "bg-forest-light",
  other: "bg-line",
};

export function Dashboard() {
  const { t, locale } = useI18n();
  const reduce = useReducedMotion();
  const trip = sampleTrip;
  const stops = trip.stops.slice(1);
  const nights = stops.reduce((a, s) => a + s.nights, 0);
  const spent = trip.expenses.reduce((a, e) => a + e.amount, 0);
  const pct = Math.min(100, Math.round((spent / trip.budget) * 100));
  const days = Math.max(0, Math.ceil((new Date(trip.start).getTime() - Date.now()) / 86_400_000));
  const leg = trip.legs[0];
  const money = (n: number) => formatCurrency(n, trip.currency, locale);
  const dateRange = `${formatDate(trip.start, locale)} – ${formatDate(trip.end, locale, { day: "numeric", month: "short", year: "numeric" })}`;

  const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
  const item: Variants = reduce
    ? { hidden: {}, show: {} }
    : { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

  const actions = [
    { label: t.app.actions.newTrip, icon: Plus, href: "/app/trips" },
    { label: t.app.actions.addExpense, icon: Receipt, href: "/app/budget" },
    { label: t.app.actions.uploadBooking, icon: FilePlus2, href: "/app/bookings" },
    { label: t.app.actions.askAi, icon: Bot, href: "/app/itinerary" },
  ];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 md:py-10">
      <motion.header variants={item}>
        <p className="text-sm text-muted">{t.app.countdown(days)}</p>
        <h1 className="font-serif text-4xl text-forest">{t.app.greeting}</h1>
      </motion.header>

      {/* Active trip */}
      <motion.div variants={item}>
        <Card className="overflow-hidden md:grid md:grid-cols-[1.3fr_1fr]">
          <div className="relative">
            <Photo src={stops[2].image} alt={stops[2].city} priority className="h-56 md:h-full md:min-h-80" sizes="(max-width: 768px) 100vw, 55vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-forest/85 via-forest/20 to-transparent" aria-hidden />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              <Badge tone="confirmed" className="mb-2">{t.app.activeTrip}</Badge>
              <h2 className="font-serif text-3xl leading-tight">{trip.name}</h2>
              <p className="mt-1 flex items-center gap-2 text-sm text-mint">
                <CalendarDays className="size-4" aria-hidden /> {dateRange} · {stops.length} {t.app.stops} · {nights} {t.app.nights}
              </p>
            </div>
          </div>
          <div className="flex flex-col p-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-sage">{t.app.route}</p>
            <div className="mx-auto h-60 w-full max-w-56 md:h-auto md:min-h-64 md:flex-1">
              <RouteSketch stops={trip.stops} />
            </div>
            <LinkButton href={`/app/trips/${trip.id}`} variant="secondary" size="sm" className="mt-3 self-start">
              {t.app.viewTrip} <ArrowRight className="size-4" aria-hidden />
            </LinkButton>
          </div>
        </Card>
      </motion.div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Next train */}
        <motion.div variants={item}>
          <Card className="h-full p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-widest text-sage">{t.app.nextTrain}</p>
              <Badge tone={leg.status}>{t.app.status[leg.status]}</Badge>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-mint text-forest"><TrainFront className="size-5" aria-hidden /></span>
              <div>
                <p className="text-lg font-semibold text-forest">{leg.from} → {leg.to}</p>
                <p className="text-sm text-muted">{formatDate(leg.date, locale, { weekday: "short", day: "numeric", month: "short" })} · {leg.duration} · {leg.operator}</p>
              </div>
            </div>
            <p className="mt-4 flex items-center gap-2 rounded-xl bg-bg px-3 py-2 text-sm text-ink/80">
              <Info className="size-4 shrink-0 text-sage" aria-hidden />
              {leg.reservation ? t.app.reservationRequired : t.app.reservationNotRequired}
            </p>
            <ul className="mt-4 space-y-2 border-t border-line pt-4">
              {trip.legs.slice(1).map((l) => (
                <li key={l.from + l.to} className="flex items-center justify-between text-sm">
                  <span className="text-ink/80">{l.from} → {l.to}</span>
                  <Badge tone={l.status}>{t.app.status[l.status]}</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </motion.div>

        {/* Budget */}
        <motion.div variants={item}>
          <Card className="h-full p-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-sage">{t.app.budget}</p>
            <div className="mt-3 flex items-end justify-between">
              <div>
                <p className="text-sm text-muted">{t.app.spent}</p>
                <p className="font-serif text-3xl text-forest">{money(spent)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted">{t.app.remaining}</p>
                <p className="text-lg font-semibold text-forest">{money(trip.budget - spent)}</p>
              </div>
            </div>
            <div
              className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-bg"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${t.app.spent} ${pct}%`}
            >
              {trip.expenses.map((e) => (
                <motion.span
                  key={e.category}
                  className={categoryColor[e.category]}
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: `${(e.amount / trip.budget) * 100}%` }}
                  transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
                />
              ))}
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {trip.expenses.map((e) => (
                <li key={e.category} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-ink/80">
                    <span className={`size-2.5 rounded-full ${categoryColor[e.category]}`} aria-hidden />
                    {t.app.categories[e.category]}
                  </span>
                  <span className="tabular-nums text-muted">{money(e.amount)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </motion.div>
      </div>

      {/* Stops */}
      <motion.section variants={item} aria-labelledby="stops-heading">
        <h2 id="stops-heading" className="mb-3 font-serif text-2xl text-forest">{t.app.route}</h2>
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          {stops.map((s, i) => (
            <Link key={s.id} href={`/app/trips/${trip.id}`} className="group w-40 shrink-0 snap-start">
              <div className="relative overflow-hidden rounded-2xl">
                <Photo src={s.image} alt={s.city} className="aspect-[3/4] transition-transform duration-500 group-hover:scale-105" sizes="160px" />
                <span className="absolute left-2 top-2 grid size-6 place-items-center rounded-full bg-surface text-xs font-semibold text-forest">{i + 1}</span>
              </div>
              <p className="mt-2 font-semibold text-forest">{s.city}</p>
              <p className="text-xs text-muted">{formatDate(s.arrival, locale)} · {s.nights} {t.app.nights}</p>
            </Link>
          ))}
        </div>
      </motion.section>

      {/* Quick actions */}
      <motion.section variants={item} aria-labelledby="qa-heading">
        <h2 id="qa-heading" className="mb-3 font-serif text-2xl text-forest">{t.app.quickActions}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {actions.map(({ label, icon: Icon, href }) => (
            <Link key={label} href={href} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-sm font-medium text-forest shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift">
              <Icon className="size-5 text-sage" aria-hidden /> {label}
            </Link>
          ))}
        </div>
      </motion.section>

      <p className="flex items-center gap-2 text-xs text-muted"><Info className="size-3.5" aria-hidden /> {t.app.sampleNotice}</p>
    </motion.div>
  );
}
