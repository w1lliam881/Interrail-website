"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { themes } from "@/features/destinations/themes";
import { tripActions, useTrips } from "@/features/trips/store";
import { latestTrip } from "@/features/trips/select";
import { createTripFrom } from "@/features/trips/compose";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { DestinationBrowser } from "@/components/trips/destination-picker";
import { destinations, type Destination } from "@/features/destinations/data";
import { useSaved } from "@/features/saved/store";
import dynamicImport from "next/dynamic";

const DiscoverMap = dynamicImport(() => import("@/components/discover/discover-map").then((m) => m.DiscoverMap), {
  ssr: false,
  loading: () => <div className="mt-4 h-[70svh] min-h-[420px] rounded-sm border border-line bg-[#EFEBE1]" aria-busy="true" />,
});

/** A horizontal band of photos with varied heights – an editorial collection, not a grid of identical cards. */
function Collection({ title, items }: { title: string; items: Destination[] }) {
  const { locale } = useI18n();
  if (!items.length) return null;
  return (
    <section className="mt-20">
      <h3 className="font-serif text-3xl text-night md:text-4xl">{title}</h3>
      <ul className="-mx-4 mt-6 flex snap-x items-end gap-4 overflow-x-auto px-4 pb-3 sm:-mx-8 sm:px-8">
        {items.map((d, i) => (
          <li key={d.id} className={cn("shrink-0 snap-start", i % 3 === 0 ? "w-64 sm:w-80" : "w-48 sm:w-60")}>
            <Link href={`/app/discover/${d.id}`} className="group block">
              <Photo id={d.id} alt={d.name[locale]} className={cn("[&>div]:rounded-sm", i % 3 === 0 ? "[&>div]:aspect-[3/4]" : "[&>div]:aspect-[4/5]")} imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" sizes="320px" />
              <p className="mt-2 font-serif text-xl text-night group-hover:text-signal">{d.name[locale]}</p>
              <p className="text-xs text-muted">{d.country[locale]}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
import { cn } from "@/lib/utils";

function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.div>
  );
}

export default function DiscoverPage() {
  const { t, locale } = useI18n();
  const dc = t.discover;
  const router = useRouter();
  const trips = useTrips();
  const trip = trips?.length ? latestTrip(trips) : null;
  const inRoute = useMemo(() => new Set(trip?.stops.map((s) => s.destinationId) ?? []), [trip]);
  const [lead, ...rest] = themes;
  const saved = useSaved();
  const savedPlaces = saved.map((id) => destinations.find((d) => d.id === id)).filter(Boolean) as Destination[];
  const pick = (fn: (d: Destination) => boolean, n = 10) => destinations.filter(fn).sort((a, b) => (b.population ?? 0) - (a.population ?? 0)).slice(0, n);
  const c = dc.collections;
  const collections: [string, Destination[]][] = [
    [c.mountains, pick((d) => d.tags.includes("mountains"))],
    [c.coast, pick((d) => d.tags.includes("coast"))],
    [c.scenic, pick((d) => d.tags.includes("scenic"))],
    [c.gems, destinations.filter((d) => (d.population ?? 0) > 0 && (d.population ?? 0) < 120_000).sort((a, b) => a.name[locale].localeCompare(b.name[locale], locale)).slice(0, 12)],
    [c.food, pick((d) => d.tags.includes("food"))],
  ];

  const makeTrip = (themeId: string) => {
    const th = themes.find((x) => x.id === themeId)!;
    const id = createTripFrom({ name: th.title[locale], originId: trip?.originId ?? "stockholm", ids: th.destinations, locale });
    toast(dc.created);
    router.push(`/app/trips/${id}`);
  };

  return (
    <div>
      {/* Lead theme as a cover */}
      <section className="relative h-[78svh] min-h-[520px] overflow-hidden text-white">
        <Photo id={lead.cover} alt={lead.title[locale]} priority sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} />
        <div className="absolute inset-0 bg-gradient-to-t from-night via-night/40 to-night/10" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-14 sm:px-8 md:pb-20">
          <p className="text-sand">{dc.title}</p>
          <h1 className="mt-2 max-w-4xl font-serif text-[clamp(2.75rem,7vw,5.75rem)] leading-[0.95]">{lead.title[locale]}</h1>
          <p className="mt-5 max-w-xl text-lg text-white/80">{lead.intro[locale]}</p>
          <p className="mt-4 text-white/60">{lead.destinations.map((id) => dName(destinationById[id], locale)).join(" · ")}</p>
          <button onClick={() => makeTrip(lead.id)} className="mt-8 inline-flex items-center gap-2 self-start rounded-full bg-signal px-6 py-3.5 font-medium hover:bg-[#9c3f1e]">
            {dc.makeTrip} <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <p className="mx-auto max-w-2xl py-20 text-center font-serif text-3xl italic leading-snug text-night md:py-28 md:text-4xl">{dc.intro}</p>

        <section aria-labelledby="map-h">
          <h2 id="map-h" className="font-serif text-4xl text-night md:text-5xl">{dc.mapHeading}</h2>
          <p className="mt-2 max-w-xl text-ink/75">{dc.mapBody}</p>
          <div className="mt-6"><DiscoverMap /></div>
        </section>

        {savedPlaces.length > 0 && <Collection title={dc.savedHeading} items={savedPlaces} />}
        {collections.map(([title, items]) => <Collection key={title} title={title} items={items} />)}

        <div className="h-24 md:h-32" aria-hidden />
        {/* Themes: alternating editorial spreads */}
        <h2 className="sr-only">{dc.themes}</h2>
        <div className="space-y-24 md:space-y-32">
          {rest.map((th, i) => (
            <Reveal key={th.id} className="grid items-center gap-8 md:grid-cols-12 md:gap-12">
              <div className={cn("md:col-span-7", i % 2 && "md:order-2 md:col-start-6")}>
                <Photo id={th.cover} alt={th.title[locale]} credit="below" creditLabel={t.photo.by} className="[&>div]:aspect-[4/3] [&>div]:rounded-sm" sizes="(max-width: 768px) 100vw, 58vw" />
              </div>
              <div className={cn("md:col-span-5", i % 2 && "md:order-1")}>
                <p className="text-sm text-signal">{dc.places(th.destinations.length)}</p>
                <h3 className="mt-2 font-serif text-4xl leading-tight text-night md:text-5xl">{th.title[locale]}</h3>
                <p className="mt-4 text-lg leading-relaxed text-ink/80">{th.intro[locale]}</p>
                <ol className="mt-6 space-y-1.5">
                  {th.destinations.map((id, k) => (
                    <li key={id} className="flex items-baseline gap-3">
                      <span className="w-5 text-sm text-muted">{k + 1}</span>
                      <Link href={`/app/discover/${id}`} className="text-night underline decoration-line underline-offset-4 hover:decoration-signal">
                        {dName(destinationById[id], locale)}
                      </Link>
                    </li>
                  ))}
                </ol>
                <button onClick={() => makeTrip(th.id)} className="mt-8 inline-flex items-center gap-2 font-medium text-night underline decoration-signal decoration-2 underline-offset-4 hover:text-signal">
                  {dc.makeTrip} <ArrowRight className="size-4" aria-hidden />
                </button>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Everything */}
        <section className="mt-32 border-t border-night pt-10" aria-labelledby="all-h">
          <h2 id="all-h" className="font-serif text-4xl text-night md:text-5xl">{dc.all}</h2>
          <p className="mt-2 text-ink/75">{trip ? t.app.discover.addTo(trip.name) : dc.allBody}</p>
          <div className="mt-8">
            <DestinationBrowser
              linkToDetail
              extended
              originId={trip?.originId}
              inRoute={inRoute}
              onAdd={
                trip
                  ? (id) => {
                      tripActions.addStop(trip.id, id);
                      toast(dc.added(dName(destinationById[id], locale), trip.name), { actionLabel: dc.viewTrip, action: () => router.push(`/app/trips/${trip.id}`) });
                    }
                  : undefined
              }
            />
          </div>
        </section>
      </div>
    </div>
  );
}
