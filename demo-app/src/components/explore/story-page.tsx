"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, TrainFront } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import { evaluate } from "@/features/route/metrics";
import { demo, useDemo } from "@/features/demo/store";
import { stories, storyById } from "@/features/demo/content/stories";
import { userById } from "@/features/demo/content/users";
import { tripFromRoute } from "@/features/demo/add-to-trip";
import { toast } from "@/features/ui/toast";
import { AddToTripButton, LikeButton, SaveButton, SendToGroupButton, ShareButton } from "@/components/actions/item-actions";
import { Photo } from "@/components/ui/photo";
import { Avatar } from "@/components/ui/avatar";
import { StatusTag } from "@/components/ui/status-tag";
import { useHours } from "@/components/trips/route-insights";
import { cn } from "@/lib/utils";
import { detailCopy } from "./copy";

const TripMap = dynamic(() => import("@/components/map/trip-map").then((m) => m.TripMap), { ssr: false, loading: () => <div className="h-full w-full bg-surface" aria-busy="true" /> });

export function StoryPage({ id }: { id: string }) {
  const c = useCopy(detailCopy);
  const { t, locale } = useI18n();
  const router = useRouter();
  const hours = useHours();
  const s = storyById[id];
  const author = userById[s.authorId];
  const ref = { kind: "story" as const, id };
  useEffect(() => demo.pushRecent(`story:${id}`), [id]);
  const following = useDemo((st) => st.follows.includes(s.authorId));

  const ids = useMemo(() => [s.route.originId, ...s.route.stops.map((x) => x.destinationId)].filter((x) => destinationById[x]), [s]);
  const metrics = useMemo(() => evaluate(ids), [ids]);
  const nights = new Map(s.route.stops.map((x) => [x.destinationId, x.nights]));
  const pts = ids.map((x) => ({ lat: destinationById[x].lat, lon: destinationById[x].lon, label: destinationById[x].name[locale] }));
  const more = stories.filter((x) => x.id !== id).slice(0, 3);

  const start = () => {
    const trip = tripFromRoute({ name: s.title[locale], originId: s.route.originId, stops: s.route.stops, locale });
    toast(c.created(trip.name));
    router.push(`/trips/${trip.id}`);
  };

  return (
    <article>
      {/* Cover */}
      <header className="relative h-[88svh] min-h-[560px] overflow-hidden text-white">
        <Photo id={s.cover} alt={s.title[locale]} priority sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} />
        <div className="absolute inset-0 bg-gradient-to-t from-shade via-shade/40 to-shade/10" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-[1400px] flex-col justify-between px-4 pb-12 pt-6 sm:px-6 md:pb-20 lg:px-8">
          <Link href="/explore?topic=stories" className="inline-flex items-center gap-1.5 self-start rounded-sm bg-shade/45 px-3 py-2 text-sm backdrop-blur hover:bg-shade/70"><ArrowLeft className="size-4" aria-hidden /> {c.back}</Link>
          <div className="max-w-4xl">
            <p className="meta text-sand">{c.story} · {c.minRead(s.minutes)}</p>
            <h1 className="mt-3 font-serif text-[clamp(2.75rem,9vw,7rem)] leading-[0.92]">{s.title[locale]}</h1>
            <p className="mt-6 max-w-2xl font-serif text-xl italic leading-snug text-white/85 md:text-2xl">{s.dek[locale]}</p>
          </div>
        </div>
      </header>

      {/* Byline + actions */}
      <div className="border-b border-line">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <Link href={`/community/u/${s.authorId}`} className="group flex items-center gap-3">
            <Avatar userId={s.authorId} size={40} />
            <span>
              <span className="meta block text-muted">{c.by}</span>
              <span className="block text-night group-hover:text-signal">{author?.name}{following ? " ·" : ""}</span>
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-1">
            <LikeButton itemKey={`story:${id}`} showCount={false} />
            <SaveButton item={ref} label />
            <ShareButton item={ref} />
            <SendToGroupButton item={ref} />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="grid gap-14 py-14 lg:grid-cols-12 lg:py-20">
          {/* Chapters */}
          <div className="space-y-20 lg:col-span-8 lg:space-y-28">
            {s.chapters.map((ch, i) => {
              const d = ch.destinationId ? destinationById[ch.destinationId] : null;
              return (
                <section key={i} className={cn("grid items-start gap-8 md:grid-cols-2 md:gap-10", i % 2 === 1 && "md:[&>*:first-child]:order-2")} aria-labelledby={`ch-${i}`}>
                  <Photo id={ch.photo} alt={ch.heading[locale]} credit="below" creditLabel={t.photo.by} className={cn("[&>div]:rounded-sm", i % 3 === 0 ? "[&>div]:aspect-[3/4]" : "[&>div]:aspect-[4/5]")} sizes="(max-width: 768px) 100vw, 33vw" />
                  <div className="md:pt-10">
                    <p className="font-mono text-xs text-signal">{String(i + 1).padStart(2, "0")}</p>
                    <h2 id={`ch-${i}`} className="mt-2 font-serif text-3xl leading-tight text-night md:text-4xl">{ch.heading[locale]}</h2>
                    <p className="mt-5 text-lg leading-relaxed text-ink first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-6xl first-letter:leading-[0.85] first-letter:text-night">{ch.body[locale]}</p>
                    {d && (
                      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-4">
                        <Link href={`/destinations/${d.id}`} className="inline-flex items-center gap-1 text-sm text-night underline decoration-line underline-offset-4 hover:decoration-signal">{d.name[locale]} <ArrowRight className="size-3.5" aria-hidden /></Link>
                        <AddToTripButton item={{ kind: "destination", id: d.id }} label className="-ml-1 h-9" />
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Route */}
          <aside className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <h2 className="meta text-muted">{c.route}</h2>
              <ol className="mt-4">
                {ids.map((x, i) => {
                  const d = destinationById[x];
                  const leg = i > 0 ? metrics.legs[i - 1] : null;
                  return (
                    <li key={x + i}>
                      {leg && (
                        <div className="ml-[7px] flex items-center gap-3 border-l-2 border-night/70 py-2 pl-5">
                          <span className="meta flex items-center gap-1.5 text-muted">
                            <TrainFront className="size-3" aria-hidden />
                            {leg.status === "estimated" ? "?" : hours(leg.minutes[0], leg.minutes[1])}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center gap-4">
                        <span className={cn("size-4 shrink-0 rounded-md border-[3px] border-night", i === 0 ? "bg-deep" : i === ids.length - 1 ? "border-rail bg-rail" : "bg-night")} aria-hidden />
                        <Link href={`/destinations/${x}`} className="min-w-0 flex-1 font-serif text-xl text-night hover:text-signal">{d.name[locale]}</Link>
                        <span className="meta shrink-0 text-muted">{i === 0 ? c.from : c.nightsN(nights.get(x) ?? 0)}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-3 flex items-center gap-2 text-xs text-muted"><StatusTag status="indicative" /> {c.railTimes}</p>
              <div className="mt-6 aspect-[4/3] overflow-hidden rounded-sm border border-line">
                <TripMap locale={locale} points={pts} legGeometry={metrics.legs.map((l) => ({ coords: l.geometry, kind: l.status }))} interactive={false} ariaLabel={c.mapLabel(s.title[locale])} className="h-full w-full" />
              </div>
              <div className="mt-6 border-t border-line pt-6">
                <p className="font-serif text-2xl text-night">{c.startTrip}</p>
                <p className="mt-1 text-sm text-ink/80">{c.startTripBody}</p>
                <button onClick={start} className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-rail text-sm font-medium text-white hover:bg-rail-dark">{c.startTrip} <ArrowRight className="size-4" aria-hidden /></button>
              </div>
            </div>
          </aside>
        </div>

        {more.length > 0 && (
          <section className="border-t border-line pb-20 pt-10" aria-labelledby="more-h">
            <h2 id="more-h" className="font-serif text-3xl text-night">{c.moreStories}</h2>
            <ul className="mt-6 grid gap-8 md:grid-cols-3">
              {more.map((x) => (
                <li key={x.id}>
                  <Link href={`/stories/${x.id}`} className="group block">
                    <Photo id={x.cover} alt="" className="aspect-[4/5] overflow-hidden rounded-sm" imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" sizes="(max-width: 768px) 100vw, 33vw" />
                    <p className="meta mt-3 text-muted">{userById[x.authorId]?.name} · {c.minRead(x.minutes)}</p>
                    <p className="mt-1 font-serif text-2xl leading-tight text-night group-hover:text-signal">{x.title[locale]}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {more.length === 0 && <div className="h-16" />}
      </div>
    </article>
  );
}
