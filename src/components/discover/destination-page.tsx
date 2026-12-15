"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, Check, ExternalLink, Plus } from "lucide-react";
import { formatCurrency, useI18n } from "@/i18n/provider";
import { dailyEstimate } from "@/features/trips/estimate";
import { destinationById, destinations } from "@/features/destinations/data";
import { dCountry, dName } from "@/features/destinations/util";
import type { DestinationDetails } from "@/features/destinations/details";
import { themes } from "@/features/destinations/themes";
import { neighbours } from "@/features/rail/network";
import { haversineKm } from "@/features/route/distance";
import { tripActions, useTrips } from "@/features/trips/store";
import { latestTrip } from "@/features/trips/select";
import { buildRoute } from "@/features/trips/route";
import { toggleSaved, useSaved } from "@/features/saved/store";
import { mapLink, operators, stayLinks, wikiUrl, wikivoyageUrl } from "@/features/links/external";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { StatusTag } from "@/components/ui/status-tag";
import { Kicker } from "@/components/ui/kicker";
import { buttonClass, LinkButton } from "@/components/ui/button";
import { useHours } from "@/components/trips/route-insights";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false });

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export function DestinationPage({ id, details }: { id: string; details: DestinationDetails | null }) {
  const { t, locale } = useI18n();
  const dc = t.discover;
  const g = t.guide;
  const router = useRouter();
  const hours = useHours();
  const d = destinationById[id];
  const trips = useTrips();
  const saved = useSaved();
  const isSaved = saved.includes(id);
  const trip = trips?.length ? latestTrip(trips) : null;
  const inTrip = !!trip?.stops.some((s) => s.destinationId === id);
  const near = neighbours(id);
  const partOf = themes.filter((th) => th.destinations.includes(id));
  const name = dName(d, locale);
  const summary = details?.summary[locale] ?? details?.summary.en ?? null;
  const summaryLang = details?.summary[locale] ? locale : "en";
  const summaryTitle = details?.wiki[summaryLang];
  const intro = d.line?.[locale] ?? summary?.split(/(?<=\.)\s/)[0] ?? null;
  const stayRule: [number, number] = d.tags.includes("city") ? [2, 4] : d.tags.some((x) => x === "mountains" || x === "nature" || x === "coast") ? [2, 3] : [1, 2];
  const nearby = destinations
    .filter((x) => x.id !== id)
    .map((x) => ({ x, km: haversineKm(d, x) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 4);
  // Dates for accommodation links, if this place is in the active trip.
  const routePoint = trip ? buildRoute(trip).find((p) => p.destination.id === id && p.stopId) : null;
  const stays = stayLinks(d, routePoint && routePoint.nights > 0 ? { checkIn: routePoint.arrival, checkOut: addDays(routePoint.arrival, routePoint.nights), adults: trip?.travellers } : { adults: trip?.travellers });
  const cur = locale === "sv" ? "SEK" : "EUR";
  const nf = (n: number) => n.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB");

  const linkCls = "inline-flex items-center gap-1.5 text-night underline decoration-line underline-offset-4 hover:decoration-signal";

  return (
    <article>
      <header className="relative h-[72svh] min-h-[480px] overflow-hidden text-white">
        <Photo id={id} alt={name} priority sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} caption={name} />
        <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/30 to-deep/10" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-between px-4 pb-12 pt-6 sm:px-8 md:pb-16">
          <div className="flex items-center justify-between">
            <Link href="/app/discover" className="inline-flex items-center gap-1.5 rounded-full bg-deep/40 px-3.5 py-2 text-sm text-white backdrop-blur hover:bg-deep/60">
              <ArrowLeft className="size-4" aria-hidden /> {dc.back}
            </Link>
            <button onClick={() => toggleSaved(id)} aria-pressed={isSaved} className="inline-flex items-center gap-1.5 rounded-full bg-deep/40 px-3.5 py-2 text-sm text-white backdrop-blur hover:bg-deep/60">
              {isSaved ? <BookmarkCheck className="size-4 text-cream" aria-hidden /> : <Bookmark className="size-4" aria-hidden />} {isSaved ? g.saved : g.save}
            </button>
          </div>
          <div>
            <Kicker tone="light">{dCountry(d, locale)} · {g.regions[d.region]}</Kicker>
            <h1 className="mt-3 font-serif text-[clamp(3rem,9vw,7rem)] leading-[0.9] [overflow-wrap:break-word]">{name}</h1>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-8 md:grid-cols-12 md:py-20">
        <div className="md:col-span-7">
          {intro && <p className="font-serif text-3xl italic leading-snug text-night md:text-4xl">{intro}</p>}

          {/* Actions */}
          <div className="mt-8 flex flex-wrap gap-3">
            {trip ? (
              inTrip ? (
                <LinkButton href={`/app/trips/${trip.id}`} variant="secondary">
                  <Check className="size-4 text-leaf" aria-hidden /> {dc.inTrip(trip.name)}
                </LinkButton>
              ) : (
                <button
                  onClick={() => {
                    tripActions.addStop(trip.id, id);
                    toast(dc.added(name, trip.name), { actionLabel: dc.viewTrip, action: () => router.push(`/app/trips/${trip.id}`) });
                  }}
                  className={buttonClass("primary")}
                >
                  <Plus className="size-4" aria-hidden /> {dc.addToTrip(trip.name)}
                </button>
              )
            ) : null}
            <LinkButton href={`/app/trips/new?add=${id}`} variant={trip ? "secondary" : "primary"}>
              {dc.startTrip} <ArrowRight className="size-4" aria-hidden />
            </LinkButton>
          </div>

          {/* Facts */}
          <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-line py-5 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-muted">{g.facts.rail}</dt>
              <dd className="mt-0.5 text-night">{near.length}<span className="block text-xs text-muted">{g.railSub}</span></dd>
            </div>
            <div><dt className="text-muted">{g.facts.population}</dt><dd className="mt-0.5 text-night">{d.population ? nf(d.population) : g.unknown}</dd></div>
            <div><dt className="text-muted">{g.facts.stay}</dt><dd className="mt-0.5 text-night" title={g.stayRuleNote}>{g.stayRule(...stayRule)}</dd></div>
            <div>
              <dt className="text-muted">{g.facts.cost}</dt>
              <dd className="mt-0.5 text-night" title={g.costNote}>
                {formatCurrency(dailyEstimate(d.cc, "budget", cur), cur, locale)}–{formatCurrency(dailyEstimate(d.cc, "comfort", cur), cur, locale)}
                <span className="block text-xs text-muted">{g.costSub}</span>
              </dd>
            </div>
          </dl>

          {/* Experiences: each opens Discover filtered on the same character */}
          {d.tags.length > 0 && (
            <div className="mt-6">
              <p className="meta text-muted">{g.experiences}</p>
              <ul className="mt-2.5 flex flex-wrap gap-1.5">
                {d.tags.map((tg) => (
                  <li key={tg}><Link href={`/app/discover?tag=${tg}#hitta`} className="inline-flex rounded-full border border-line px-3 py-1 text-sm text-night transition-colors hover:border-forest">{t.tags[tg]}</Link></li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">{g.experiencesNote}</p>
            </div>
          )}

          {/* About */}
          {summary && (
            <section className="mt-12">
              <h2 className="font-serif text-3xl text-night">{g.about(name)}</h2>
              <p className="mt-4 text-lg leading-relaxed text-ink">{summary}</p>
              {summaryTitle && (
                <p className="mt-3 text-xs text-muted">
                  {g.source}: <a href={wikiUrl(summaryLang, summaryTitle)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Wikipedia</a> · CC BY-SA 4.0
                </p>
              )}
            </section>
          )}

          {/* See & do */}
          <section className="mt-12">
            <h2 className="font-serif text-3xl text-night">{g.see}</h2>
            {details?.attractions.length ? (
              <>
                <ol className="mt-5 divide-y divide-line border-y border-line">
                  {details.attractions.map((a, i) => {
                    const url = a.wiki[locale] ?? a.wiki.en;
                    return (
                      <li key={a.qid} className="flex items-baseline gap-4 py-3">
                        <span className="w-5 text-sm text-muted">{i + 1}</span>
                        <span className="flex-1 text-night">{url ? <a href={url} target="_blank" rel="noopener noreferrer" className={linkCls}>{a.label[locale]}</a> : a.label[locale]}</span>
                        {a.lat != null && a.lon != null && (
                          <a href={mapLink({ lat: a.lat, lon: a.lon }).url} target="_blank" rel="noopener noreferrer" className="text-xs text-muted hover:text-night">{mapLink(a as { lat: number; lon: number }).label}</a>
                        )}
                      </li>
                    );
                  })}
                </ol>
                <p className="mt-2 text-xs text-muted">{g.seeNote}</p>
              </>
            ) : (
              <p className="mt-3 text-ink">{g.noSee}</p>
            )}
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {(details?.wikivoyage[locale] || details?.wikivoyage.en) && (
                <a href={wikivoyageUrl(details!.wikivoyage[locale] ? locale : "en", (details!.wikivoyage[locale] ?? details!.wikivoyage.en)!)} target="_blank" rel="noopener noreferrer" className={linkCls}>
                  {g.wikivoyage} <ExternalLink className="size-3" aria-hidden />
                </a>
              )}
              {details?.website && (
                <a href={details.website} target="_blank" rel="noopener noreferrer" className={linkCls}>{g.official} <ExternalLink className="size-3" aria-hidden /></a>
              )}
            </div>
          </section>

          {/* Stay */}
          <section className="mt-12">
            <h2 className="font-serif text-3xl text-night">{g.stay}</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {stays.map((l) => (
                <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-night/20 px-4 py-2 text-sm font-medium text-night hover:border-night">
                  {l.label} <ExternalLink className="size-3.5" aria-hidden />
                </a>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">{g.stayNote}</p>
          </section>

          {partOf.length > 0 && (
            <section className="mt-12">
              <h2 className="text-sm text-muted">{dc.inThemes}</h2>
              <ul className="mt-2 space-y-1">
                {partOf.map((th) => <li key={th.id}><Link href={`/app/journeys/${th.id}`} className="font-serif text-2xl text-night hover:text-signal">{th.title[locale]}</Link></li>)}
              </ul>
            </section>
          )}
        </div>

        <aside className="md:col-span-5">
          <TripMap locale={locale} points={[{ lat: d.lat, lon: d.lon, label: name }]} interactive={false} ariaLabel={name} className="aspect-[4/3] w-full rounded-sm border border-line" />

          <h2 className="mt-10 font-serif text-2xl text-night">{g.byTrain}</h2>
          {near.length === 0 ? (
            <p className="mt-3 text-sm text-ink">
              {g.noRail}{" "}
              {operators[d.cc] && <a href={operators[d.cc].url} target="_blank" rel="noopener noreferrer" className={linkCls}>{operators[d.cc].name}</a>}
            </p>
          ) : (
            <>
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {near.map(({ id: nid, edge }) => (
                  <li key={nid}>
                    <Link href={`/app/discover/${nid}`} className="group flex items-center gap-4 py-3">
                      <Photo id={nid} alt="" className="size-12 shrink-0 [&>div]:rounded-sm" sizes="48px" />
                      <span className="flex-1 font-serif text-xl text-night group-hover:text-signal">{dName(destinationById[nid], locale)}</span>
                      <span className="text-right text-sm text-muted">
                        {hours(edge.minutes[0], edge.minutes[1])}
                        <span className="block text-xs">{edge.transfers === 0 ? t.engine.direct : t.engine.changes(edge.transfers)}</span>
                        {edge.reservation === "required" && <span className="block text-xs text-sand">{t.engine.reservation}</span>}
                        {edge.night && <span className="block text-xs text-sand">{t.engine.night}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-2 flex items-center gap-2 text-xs text-muted"><StatusTag status="indicative" /> {t.engine.legend}</p>
              <p className="mt-4 text-sm text-ink">
                {g.readGuide}{" "}
                {near.some((x) => x.edge.reservation === "required") && <><Link href="/guide#reservations" className={linkCls}>{g.guideLinks.reservations}</Link>{" · "}</>}
                {near.some((x) => x.edge.night) && <><Link href="/guide#night" className={linkCls}>{g.guideLinks.night}</Link>{" · "}</>}
                <Link href="/guide#pass" className={linkCls}>{g.guideLinks.pass}</Link>
              </p>
            </>
          )}

          <h2 className="mt-10 font-serif text-2xl text-night">{g.nearby}</h2>
          <ul className="mt-3 grid grid-cols-2 gap-4">
            {nearby.map(({ x, km }) => (
              <li key={x.id}>
                <Link href={`/app/discover/${x.id}`} className="group block">
                  <Photo id={x.id} alt={dName(x, locale)} className="[&>div]:aspect-[4/3] [&>div]:rounded-sm" sizes="200px" />
                  <p className="mt-2 font-serif text-lg text-night group-hover:text-signal">{dName(x, locale)}</p>
                  <p className="text-xs text-muted">≈ {nf(Math.round(km / 10) * 10)} km</p>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">{g.nearbyNote}</p>
        </aside>
      </div>
    </article>
  );
}
