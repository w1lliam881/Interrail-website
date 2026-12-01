"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, MapPin, Moon } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById, destinations } from "@/features/destinations/data";
import type { DestinationDetails } from "@/features/destinations/details";
import { themes } from "@/features/destinations/themes";
import { neighbours } from "@/features/rail/network";
import { haversineKm } from "@/features/route/distance";
import { mapLink, operators, stayLinks, wikiUrl, wikivoyageUrl } from "@/features/links/external";
import { demo } from "@/features/demo/store";
import { gems } from "@/features/demo/content/gems";
import { posts } from "@/features/demo/content/posts";
import { users } from "@/features/demo/content/users";
import { bestMonths, gemKind, hasPhoto, monthRanges, priceLevel, priceSymbol, stayRange } from "@/features/explore/meta";
import { AddToTripButton, SaveButton, SendToGroupButton, ShareButton } from "@/components/actions/item-actions";
import { Photo } from "@/components/ui/photo";
import { Avatar } from "@/components/ui/avatar";
import { StatusTag } from "@/components/ui/status-tag";
import { useHours } from "@/components/trips/route-insights";
import { GemCard } from "@/components/explore/gem-card";
import { cn } from "@/lib/utils";
import { destCopy } from "./copy";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false, loading: () => <div className="h-full w-full bg-surface" aria-busy="true" /> });

export function DestinationPage({ id, details }: { id: string; details: DestinationDetails | null }) {
  const { t, locale } = useI18n();
  const c = useCopy(destCopy);
  const hours = useHours();
  const d = destinationById[id];
  const name = d.name[locale];
  const ref = { kind: "destination" as const, id };
  useEffect(() => demo.pushRecent(`destination:${id}`), [id]);

  const near = neighbours(id);
  const partOf = themes.filter((th) => th.destinations.includes(id));
  const summary = details?.summary[locale] ?? details?.summary.en ?? null;
  const summaryLang = details?.summary[locale] ? locale : "en";
  const summaryTitle = details?.wiki[summaryLang];
  const intro = d.line?.[locale] ?? summary?.split(/(?<=\.)\s/)[0] ?? null;
  const [lo, hi] = stayRange(d);
  const price = priceLevel(d.cc);
  const nf = (n: number) => n.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB");

  const nearGems = useMemo(() => gems.map((g) => ({ g, km: g.destinationId === id ? 0 : Math.round(haversineKm(d, g)) })).filter((x) => x.km <= 80).sort((a, b) => a.km - b.km), [d, id]);
  const foodGems = nearGems.filter((x) => gemKind(x.g) === "food" && x.km <= 40);
  const actGems = nearGems.filter((x) => gemKind(x.g) !== "food" && x.km <= 40);
  const placePosts = useMemo(() => posts.filter((p) => p.destinationId === id || (p.gemId && gems.find((g) => g.id === p.gemId)?.destinationId === id)), [id]);
  const foodPosts = placePosts.filter((p) => p.topics.includes("food"));
  const recommenders = users.filter((u) => u.id !== "me" && u.recommends.some((r) => r === `dest:${id}` || nearGems.some((x) => x.km <= 40 && r === `gem:${x.g.id}`)));
  const visitors = users.filter((u) => u.id !== "me" && u.cities.includes(id) && !recommenders.includes(u));
  const nearby = useMemo(() => destinations.filter((x) => x.id !== id && !x.custom && hasPhoto(x.id)).map((x) => ({ x, km: haversineKm(d, x) })).sort((a, b) => a.km - b.km).slice(0, 4), [d, id]);
  const stays = stayLinks(d);
  const linkCls = "inline-flex items-center gap-1.5 text-night underline decoration-line underline-offset-4 hover:decoration-signal";

  return (
    <article>
      {/* Hero */}
      <header className="relative h-[78svh] min-h-[520px] overflow-hidden text-white">
        <Photo id={id} alt={name} priority sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} caption={name} />
        <div className="absolute inset-0 bg-gradient-to-t from-shade via-shade/35 to-shade/10" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-[1400px] flex-col justify-between px-4 pb-10 pt-6 sm:px-6 md:pb-14 lg:px-8">
          <Link href="/explore" className="inline-flex items-center gap-1.5 self-start rounded-sm bg-shade/45 px-3 py-2 text-sm backdrop-blur hover:bg-shade/70">
            <ArrowLeft className="size-4" aria-hidden /> {c.back}
          </Link>
          <div>
            <p className="meta text-sand">{d.country[locale]} · {t.guide.regions[d.region]}</p>
            <h1 className="mt-2 font-serif text-[clamp(3rem,10vw,8rem)] leading-[0.9]">{name}</h1>
            {intro && <p className="mt-5 max-w-2xl font-serif text-xl italic leading-snug text-white/85 md:text-2xl">{intro}</p>}
          </div>
        </div>
      </header>

      {/* Action bar */}
      <div className="border-b border-line bg-deep">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-2 px-4 py-3 sm:px-6 lg:px-8">
          <AddToTripButton item={ref} variant="solid" className="rounded-md" />
          <SaveButton item={ref} label />
          <ShareButton item={ref} label />
          <SendToGroupButton item={ref} label className="hidden sm:inline-flex" />
          <SendToGroupButton item={ref} className="sm:hidden" />
          <Link href={`/explore?view=map&focus=destination:${id}`} className="ml-auto inline-flex h-10 items-center gap-1.5 px-2 text-sm text-night hover:text-signal">
            <MapPin className="size-4" aria-hidden /> <span className="hidden sm:inline">{c.openMap}</span>
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        {/* Facts – like a departure board */}
        <dl className="grid grid-cols-2 border-b border-line md:grid-cols-5">
          {[
            [c.facts.location, `${d.lat.toFixed(2)}° N, ${d.lon.toFixed(2)}° ${d.lon >= 0 ? "E" : "W"}`, null],
            [c.facts.best, monthRanges(bestMonths(d), locale), "estimated"],
            [c.facts.stay, c.nights(lo, hi), "estimated"],
            [c.facts.price, `${priceSymbol(price)} · ${c.priceNames[price - 1]}`, "estimated"],
            [c.facts.rail, near.length ? c.railLinks(near.length) : "—", near.length ? "indicative" : null],
          ].map(([k, v, s], i) => (
            <div key={k as string} className={cn("py-5 pr-4", i > 0 && "md:border-l md:border-line md:pl-5", i % 2 === 1 && "border-l border-line pl-4 md:pl-5")}>
              <dt className="meta text-muted">{k}</dt>
              <dd className="mt-1.5 font-serif text-xl text-night first-letter:uppercase">{v}</dd>
              {s && <StatusTag status={s as "estimated" | "indicative"} className="mt-1" />}
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-muted">{c.estimateNote}</p>

        <div className="mt-14 grid gap-14 lg:grid-cols-12">
          <div className="space-y-16 lg:col-span-7">
            {summary && (
              <section aria-labelledby="about-h">
                <h2 id="about-h" className="font-serif text-3xl text-night md:text-4xl">{c.about(name)}</h2>
                <p className="mt-5 text-lg leading-relaxed text-ink">{summary}</p>
                {summaryTitle && (
                  <p className="meta mt-4 text-muted">
                    {c.source}: <a href={wikiUrl(summaryLang, summaryTitle)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-night">Wikipedia</a> · CC BY-SA 4.0
                  </p>
                )}
              </section>
            )}

            <section aria-labelledby="see-h">
              <h2 id="see-h" className="font-serif text-3xl text-night md:text-4xl">{c.see}</h2>
              {details?.attractions.length ? (
                <>
                  <ol className="mt-5 border-t border-line">
                    {details.attractions.map((a, i) => {
                      const url = a.wiki[locale] ?? a.wiki.en;
                      return (
                        <li key={a.qid} className="flex items-baseline gap-4 border-b border-line py-3.5">
                          <span className="meta w-6 text-signal">{String(i + 1).padStart(2, "0")}</span>
                          <span className="flex-1 text-lg text-night">{url ? <a href={url} target="_blank" rel="noopener noreferrer" className={linkCls}>{a.label[locale]}</a> : a.label[locale]}</span>
                          {a.lat != null && a.lon != null && <a href={mapLink({ lat: a.lat, lon: a.lon }).url} target="_blank" rel="noopener noreferrer" className="meta text-muted hover:text-night">{mapLink({ lat: a.lat, lon: a.lon }).label}</a>}
                        </li>
                      );
                    })}
                  </ol>
                  <p className="meta mt-3 text-muted">{c.seeNote}</p>
                </>
              ) : (
                <p className="mt-3 text-ink/80">{c.noSee}</p>
              )}
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                {(details?.wikivoyage[locale] || details?.wikivoyage.en) && (
                  <a href={wikivoyageUrl(details!.wikivoyage[locale] ? locale : "en", (details!.wikivoyage[locale] ?? details!.wikivoyage.en)!)} target="_blank" rel="noopener noreferrer" className={linkCls}>Wikivoyage <ExternalLink className="size-3" aria-hidden /></a>
                )}
                {details?.website && <a href={details.website} target="_blank" rel="noopener noreferrer" className={linkCls}>{t.guide.official} <ExternalLink className="size-3" aria-hidden /></a>}
              </div>
            </section>

            <TipsSection id="food-h" title={c.food} gemsList={foodGems.map((x) => x.g)} postsList={foodPosts} demoTips={c.suggestions.food} />
            <TipsSection id="act-h" title={c.activities} gemsList={actGems.map((x) => x.g)} postsList={placePosts.filter((p) => !p.topics.includes("food"))} demoTips={c.suggestions.act} />

            <section aria-labelledby="stay-h" className="border-y border-line py-8">
              <h2 id="stay-h" className="font-serif text-3xl text-night">{c.stay}</h2>
              <p className="mt-2 text-ink/85">{c.stayBody}</p>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link href={`/hub?destination=${id}`} className="inline-flex h-11 items-center gap-2 rounded-md bg-rail px-5 text-sm font-medium text-white hover:bg-rail-dark">{c.stayHub} <ArrowRight className="size-4" aria-hidden /></Link>
                <span className="meta text-muted">{c.stayExternal}:</span>
                {stays.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className={cn(linkCls, "text-sm")}>{l.label} <ExternalLink className="size-3" aria-hidden /></a>)}
              </div>
            </section>

            <section aria-labelledby="comm-h">
              <h2 id="comm-h" className="font-serif text-3xl text-night md:text-4xl">{c.community}</h2>
              <p className="mt-1 text-sm text-muted">{c.communityBody}</p>
              {placePosts.length === 0 && recommenders.length === 0 && visitors.length === 0 ? (
                <p className="mt-5 border-y border-line py-6 text-ink/80">{c.noCommunity}</p>
              ) : (
                <>
                  {placePosts.length > 0 && (
                    <ul className="mt-6 grid gap-6 sm:grid-cols-2">
                      {placePosts.slice(0, 4).map((p) => (
                        <li key={p.id}>
                          <Link href={`/community/p/${p.id}`} className="group grid grid-cols-[96px_1fr] gap-4">
                            <Photo id={p.photos[0] ?? id} alt="" className="aspect-square overflow-hidden rounded-sm" sizes="96px" />
                            <span className="min-w-0">
                              <span className="flex items-center gap-2"><Avatar userId={p.authorId} size={22} /><span className="truncate text-sm text-night">{users.find((u) => u.id === p.authorId)?.name}</span></span>
                              <span className="mt-1.5 line-clamp-3 block text-sm text-ink/85 group-hover:text-night">{p.caption[locale]}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  {(recommenders.length > 0 || visitors.length > 0) && (
                    <div className="mt-8 grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
                      {recommenders.length > 0 && <People label={c.recommendedBy} ids={recommenders.map((u) => u.id)} />}
                      {visitors.length > 0 && <People label={c.beenHere} ids={visitors.map((u) => u.id)} />}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>

          <aside className="space-y-14 lg:col-span-5">
            <div className="aspect-[4/3] overflow-hidden rounded-sm border border-line">
              <TripMap locale={locale} points={[{ lat: d.lat, lon: d.lon, label: name }]} interactive={false} ariaLabel={c.mapLabel(name)} className="h-full w-full" />
            </div>

            <section aria-labelledby="train-h">
              <h2 id="train-h" className="font-serif text-3xl text-night">{c.byTrain}</h2>
              {near.length === 0 ? (
                <p className="mt-3 text-sm text-ink/80">{c.noRail} {operators[d.cc] && <a href={operators[d.cc].url} target="_blank" rel="noopener noreferrer" className={linkCls}>{operators[d.cc].name}</a>}</p>
              ) : (
                <>
                  <ul className="mt-4 border-t border-line">
                    {near.map(({ id: nid, edge }) => (
                      <li key={nid} className="border-b border-line">
                        <Link href={`/destinations/${nid}`} className="group flex items-center gap-4 py-3">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-serif text-xl text-night group-hover:text-signal">{destinationById[nid].name[locale]}</span>
                            <span className="meta block text-muted">{edge.transfers === 0 ? c.direct : c.changes(edge.transfers)}{edge.via ? ` · ${edge.via}` : ""} · {c.reservation[edge.reservation]}</span>
                          </span>
                          <span className="shrink-0 text-right font-mono text-sm text-night">
                            {hours(edge.minutes[0], edge.minutes[1])}
                            {edge.night && <span className="meta flex items-center justify-end gap-1 text-sand"><Moon className="size-3" aria-hidden />{c.night}</span>}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 flex items-center gap-2 text-xs text-muted"><StatusTag status="indicative" /> {c.railNote}</p>
                </>
              )}
            </section>

            <section aria-labelledby="gems-h">
              <h2 id="gems-h" className="font-serif text-3xl text-night">{c.gemsNearby}</h2>
              {nearGems.length === 0 ? (
                <p className="mt-3 text-sm text-ink/80">{c.gemsNone}</p>
              ) : (
                <>
                  <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8">
                    {nearGems.slice(0, 6).map(({ g, km }) => <li key={g.id}><GemCard gem={g} km={km} /></li>)}
                  </ul>
                  <p className="meta mt-4 text-muted">{c.straight}</p>
                </>
              )}
            </section>

            {partOf.length > 0 && (
              <section aria-labelledby="jr-h">
                <h2 id="jr-h" className="meta text-muted">{c.inJourneys}</h2>
                <ul className="mt-3 space-y-2">
                  {partOf.map((th) => <li key={th.id}><Link href={`/journeys/${th.id}`} className="font-serif text-2xl text-night hover:text-signal">{th.title[locale]}</Link></li>)}
                </ul>
              </section>
            )}
          </aside>
        </div>

        <section className="mt-20 border-t border-line pb-20 pt-10" aria-labelledby="near-h">
          <h2 id="near-h" className="font-serif text-3xl text-night">{c.nearby}</h2>
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
            {nearby.map(({ x, km }) => (
              <li key={x.id}>
                <Link href={`/destinations/${x.id}`} className="group block">
                  <Photo id={x.id} alt={x.name[locale]} className="aspect-[4/5] overflow-hidden rounded-sm" imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" sizes="(max-width: 768px) 50vw, 25vw" />
                  <p className="mt-3 font-serif text-xl text-night group-hover:text-signal">{x.name[locale]}</p>
                  <p className="meta text-muted">{x.country[locale]} · ≈ {nf(Math.round(km / 10) * 10)} km</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}

function People({ label, ids }: { label: string; ids: string[] }) {
  return (
    <div>
      <p className="meta text-muted">{label}</p>
      <ul className="mt-3 space-y-2">
        {ids.slice(0, 5).map((uid) => {
          const u = users.find((x) => x.id === uid)!;
          return (
            <li key={uid}>
              <Link href={`/community/u/${uid}`} className="group flex items-center gap-3">
                <Avatar userId={uid} size={32} />
                <span className="min-w-0"><span className="block truncate text-sm text-night group-hover:text-signal">{u.name}</span><span className="block truncate text-xs text-muted">@{u.handle}</span></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TipsSection({ id, title, gemsList, postsList, demoTips }: { id: string; title: string; gemsList: import("@/features/demo/types").Gem[]; postsList: import("@/features/demo/types").Post[]; demoTips: { t: string; b: string }[] }) {
  const c = useCopy(destCopy);
  const { locale } = useI18n();
  const real = gemsList.length + postsList.length;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="font-serif text-3xl text-night md:text-4xl">{title}</h2>
      {gemsList.length > 0 && (
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3">
          {gemsList.slice(0, 3).map((g) => <li key={g.id}><GemCard gem={g} tall /></li>)}
        </ul>
      )}
      {postsList.length > 0 && (
        <ul className="mt-6 border-t border-line">
          {postsList.slice(0, 3).map((p) => (
            <li key={p.id} className="border-b border-line">
              <Link href={`/community/p/${p.id}`} className="group flex items-start gap-3 py-3">
                <Avatar userId={p.authorId} size={28} />
                <span className="line-clamp-2 text-sm text-ink/85 group-hover:text-night">{p.caption[locale]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {real < 2 && (
        <>
          <ul className="mt-6 border-t border-line">
            {demoTips.map((tip) => (
              <li key={tip.t} className="grid gap-1 border-b border-line py-4 sm:grid-cols-[14rem_1fr] sm:gap-6">
                <p className="font-serif text-lg text-night">{tip.t}</p>
                <p className="text-sm text-ink/85">{tip.b}</p>
              </li>
            ))}
          </ul>
          <p className="meta mt-3 text-muted">{c.demoSuggestion} – {c.demoSuggestionNote}</p>
        </>
      )}
    </section>
  );
}
