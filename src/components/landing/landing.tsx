"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Bot, Check, FolderLock, Map, Route, Ticket, Wallet, ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Photo } from "@/components/ui/photo";
import { RouteSketch } from "@/components/route-sketch";
import { highlightDestinations, sampleTrip } from "@/lib/sample-data";

function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-sage">{children}</p>;
}

export function Landing() {
  const { t } = useI18n();
  const f = t.features.items;
  const features = [
    { icon: Route, ...f.route },
    { icon: Map, ...f.map },
    { icon: Bot, ...f.ai },
    { icon: Wallet, ...f.budget },
    { icon: FolderLock, ...f.vault },
    { icon: Ticket, ...f.pass },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 md:grid-cols-[1.1fr_0.9fr] md:pb-24 md:pt-16">
          <Reveal>
            <Eyebrow>{t.hero.eyebrow}</Eyebrow>
            <h1 className="font-serif text-[2.6rem] leading-[1.05] text-forest sm:text-6xl">{t.hero.title}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/80">{t.hero.subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/signup" size="lg">
                {t.hero.ctaPrimary} <ArrowRight className="size-4" aria-hidden />
              </LinkButton>
              <LinkButton href="/demo" variant="secondary" size="lg">{t.hero.ctaSecondary}</LinkButton>
            </div>
            <p className="mt-4 text-sm text-muted">{t.hero.note}</p>
          </Reveal>

          <Reveal delay={0.15} className="relative mx-auto w-full max-w-sm">
            <div className="absolute -right-6 -top-6 h-40 w-40 rounded-full bg-sand/40 blur-3xl" aria-hidden />
            <Card className="relative overflow-hidden bg-forest p-5 text-white shadow-lift">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-widest text-mint/80">{t.hero.routeLabel}</p>
                  <p className="font-serif text-xl">{sampleTrip.name}</p>
                </div>
                <Badge tone="confirmed">{sampleTrip.stops.length} {t.app.stops}</Badge>
              </div>
              <div className="mt-3 aspect-[4/5]">
                <RouteSketch stops={sampleTrip.stops} dark />
              </div>
            </Card>
            <Card className="absolute -bottom-6 -left-4 flex items-center gap-3 px-4 py-3 sm:-left-10">
              <span className="grid size-9 place-items-center rounded-full bg-mint text-forest">
                <Bot className="size-4" aria-hidden />
              </span>
              <div className="text-xs">
                <p className="font-semibold text-forest">Köpenhamn → Berlin</p>
                <p className="text-muted">≈ 7 h · <span className="text-[#7a5a2c]">{t.app.status.estimated}</span></p>
              </div>
            </Card>
          </Reveal>
        </div>

        {/* Photo strip */}
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-4 pb-8 sm:px-6 md:grid-cols-4">
          {highlightDestinations.map((d, i) => (
            <Reveal key={d.city} delay={i * 0.06}>
              <div className="group relative overflow-hidden rounded-[var(--radius-card)]">
                <Photo src={d.image} alt={d.city} className="aspect-[4/5] transition-transform duration-700 group-hover:scale-105" sizes="(max-width: 768px) 50vw, 25vw" />
                <div className="absolute inset-0 bg-gradient-to-t from-forest/70 via-transparent" aria-hidden />
                <p className="absolute bottom-3 left-4 font-serif text-xl text-white">{d.city}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <Reveal className="max-w-2xl">
          <Eyebrow>{t.features.eyebrow}</Eyebrow>
          <h2 className="font-serif text-4xl text-forest sm:text-5xl">{t.features.title}</h2>
        </Reveal>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, body }, i) => (
            <Reveal key={title} delay={(i % 3) * 0.06}>
              <Card className="h-full p-6 transition-shadow duration-300 hover:shadow-lift">
                <span className="grid size-11 place-items-center rounded-2xl bg-mint text-forest">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-forest">{title}</h3>
                <p className="mt-2 leading-relaxed text-ink/75">{body}</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 bg-forest text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-sand">{t.how.eyebrow}</p>
            <h2 className="font-serif text-4xl sm:text-5xl">{t.how.title}</h2>
          </Reveal>
          <ol className="relative mt-14 grid gap-10 md:grid-cols-3">
            <div className="absolute left-5 top-5 hidden h-px w-[calc(100%-2.5rem)] border-t border-dashed border-mint/30 md:block" aria-hidden />
            {t.how.steps.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.1}>
                <li className="relative list-none">
                  <span className="relative grid size-10 place-items-center rounded-full bg-sand font-serif text-lg text-forest">{i + 1}</span>
                  <h3 className="mt-5 text-xl font-semibold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-mint/85">{s.body}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <Eyebrow>{t.pricing.eyebrow}</Eyebrow>
          <h2 className="font-serif text-4xl text-forest sm:text-5xl">{t.pricing.title}</h2>
          <p className="mt-4 text-lg text-ink/75">{t.pricing.subtitle}</p>
        </Reveal>
        <div className="mx-auto mt-12 grid max-w-3xl gap-4 md:grid-cols-2">
          <Reveal>
            <Card className="h-full p-7">
              <p className="font-semibold text-forest">{t.pricing.free.name}</p>
              <p className="mt-2 font-serif text-5xl text-forest">{t.pricing.free.price}</p>
              <ul className="mt-6 space-y-3">
                {t.pricing.free.items.map((it) => (
                  <li key={it} className="flex gap-3 text-ink/80"><Check className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden />{it}</li>
                ))}
              </ul>
            </Card>
          </Reveal>
          <Reveal delay={0.08}>
            <Card className="relative h-full border-forest p-7 shadow-lift ring-1 ring-forest">
              <p className="font-semibold text-forest">{t.pricing.trip.name}</p>
              <p className="mt-2 font-serif text-5xl text-forest">{t.pricing.trip.price}</p>
              <p className="text-sm text-muted">{t.pricing.trip.per}</p>
              <ul className="mt-6 space-y-3">
                {t.pricing.trip.items.map((it) => (
                  <li key={it} className="flex gap-3 text-ink/80"><Check className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden />{it}</li>
                ))}
              </ul>
              <LinkButton href="/signup" className="mt-7 w-full">{t.pricing.trip.cta}</LinkButton>
            </Card>
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-mint px-6 py-14 text-center sm:px-12">
            <h2 className="font-serif text-4xl text-forest sm:text-5xl">{t.cta.title}</h2>
            <p className="mx-auto mt-4 max-w-lg text-lg text-ink/75">{t.cta.body}</p>
            <LinkButton href="/signup" size="lg" className="mt-8">{t.cta.button} <ArrowRight className="size-4" aria-hidden /></LinkButton>
          </div>
        </Reveal>
      </section>
    </>
  );
}
