"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Clock, MapPin, MessageCircle, TrainFront } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import { userById } from "@/features/demo/content/users";
import type { FeedEntry, Reason } from "@/features/explore/feed";
import { monthRanges, priceSymbol } from "@/features/explore/meta";
import { AddToTripButton, LikeButton, SaveButton, SendToGroupButton, ShareButton } from "@/components/actions/item-actions";
import { Photo } from "@/components/ui/photo";
import { StatusTag } from "@/components/ui/status-tag";
import { cn } from "@/lib/utils";
import { CommentsSheet, relTime, useComments } from "./comments-sheet";
import { AuthorRow, ClipMedia, LikeableMedia, entryView, reasonText } from "./entry";
import { exploreCopy } from "./copy";

/** Instagram-style vertical card. Every action is real (shared demo store). */
export function FeedCard({ entry, reason, onViewMap, priority }: { entry: FeedEntry; reason: Reason | null; onViewMap: (key: string) => void; priority?: boolean }) {
  const c = useCopy(exploreCopy);
  const { t, locale } = useI18n();
  const v = entryView(entry, locale, c);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const key = entry.key;
  const seed = entry.type === "post" ? entry.post.comments : undefined;
  const comments = useComments(key, seed);
  const why = reasonText(reason, c, t.tags, locale);
  const hasMap = entry.lat != null;

  if (entry.type === "journey") return <JourneyCard entry={entry} why={why} onViewMap={onViewMap} />;
  if (entry.type === "story") return <StoryCard entry={entry} why={why} />;

  const ref = entry.ref;
  const isPost = entry.type === "post";
  const aspect = isPost ? "aspect-[4/5]" : entry.type === "gem" ? "aspect-[4/5]" : "aspect-[5/4]";
  const longCaption = v.caption.length > 140;

  return (
    <article className="overflow-hidden bg-paper shadow-soft sm:rounded-md sm:border sm:border-line" aria-label={v.title || v.kindLabel}>
      {/* Header */}
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        {v.authorId ? (
          <AuthorRow userId={v.authorId} sub={[v.title, relTime(entry.createdAt ?? new Date().toISOString(), locale)].filter(Boolean).join(" · ")} href={entry.destinationId ? `/destinations/${entry.destinationId}` : undefined} />
        ) : (
          <div className="min-w-0">
            <p className="meta text-signal">{v.kindLabel}</p>
            <p className="truncate text-xs text-muted">{v.sub}</p>
          </div>
        )}
        {why && <span className="meta hidden shrink-0 text-sand sm:inline">{why}</span>}
      </header>

      {/* Media */}
      <LikeableMedia itemKey={key} label={c.likeHint}>
        {isPost && entry.post.kind === "clip" && entry.post.photos.length > 1 ? (
          <ClipMedia photos={entry.post.photos} alt={v.caption.slice(0, 120)} className={aspect} sizes="(max-width: 640px) 100vw, 600px" />
        ) : (
          <div className={cn("relative", aspect)}>
            <Photo id={v.photo} alt={v.title || v.caption.slice(0, 120)} className="absolute inset-0" sizes="(max-width: 640px) 100vw, 600px" priority={priority} credit="overlay" creditLabel={t.photo.by} />
            {isPost && entry.post.photos.length > 1 && (
              <span className="meta absolute right-3 top-3 rounded-full bg-shade/55 px-2 py-1 text-white backdrop-blur">1/{entry.post.photos.length}</span>
            )}
            {!isPost && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-shade/85 via-shade/30 to-transparent p-4 pt-16 text-white">
                <h2 className="font-serif text-3xl leading-tight">{v.title}</h2>
                {entry.type === "gem" && entry.gem.photoShows && <p className="mt-1 text-xs text-white/75">{entry.gem.photoShows[locale]}</p>}
              </div>
            )}
          </div>
        )}
      </LikeableMedia>

      {/* Action bar */}
      <div className="flex items-center justify-between px-2 pt-1.5">
        <div className="flex items-center">
          <LikeButton itemKey={key} base={isPost ? entry.post.likes : 0} showCount={isPost} />
          <button onClick={() => setOpen(true)} className="inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-night hover:bg-surface" aria-label={`${c.comment} (${comments.length})`}>
            <MessageCircle className="size-5" aria-hidden />
            {comments.length > 0 && <span className="font-mono text-xs tabular-nums">{comments.length}</span>}
          </button>
          {ref && <ShareButton item={ref} />}
          {ref && <SendToGroupButton item={ref} />}
        </div>
        {ref && <SaveButton item={ref} />}
      </div>

      <div className="px-4 pb-4">
        {/* Facts for places */}
        {entry.type === "gem" && (
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1"><TrainFront className="size-3.5" aria-hidden />{c.fromStation(entry.gem.distanceKm.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB"), entry.gem.station)}</span>
            <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden />{c.hours(entry.gem.hours)}</span>
            <span>{priceSymbol(entry.gem.budget)} <span className="text-muted/80">({c.estimate})</span></span>
          </p>
        )}
        {entry.type === "destination" && (
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span>{c.bestTime}: {monthRanges(entry.months, locale)}</span>
            <span>{c.priceLevel}: {priceSymbol(entry.budget ?? 2)}</span>
            <StatusTag status="estimated" />
          </p>
        )}
        {v.caption && (
          <p className={cn("mt-2 text-[15px] leading-relaxed text-ink", !expanded && "line-clamp-3")}>
            {v.caption}
          </p>
        )}
        {longCaption && (
          <button onClick={() => setExpanded((x) => !x)} className="mt-0.5 text-sm text-muted hover:text-night">{expanded ? c.less : c.more}</button>
        )}
        {comments.length > 0 && (
          <button onClick={() => setOpen(true)} className="mt-2 block text-left text-sm text-muted hover:text-night">
            {comments.length > 1 ? c.viewAllComments(comments.length) : <><span className="font-medium text-ink">{comments[0].authorId === "me" ? c.you : userById[comments[0].authorId]?.name.split(" ")[0]}</span> {comments[0].text.slice(0, 90)}</>}
          </button>
        )}
        {why && <p className="meta mt-2 text-sand sm:hidden">{why}</p>}

        {/* Secondary actions */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          {ref && <AddToTripButton item={ref} variant="solid" className="h-9 px-3.5" />}
          {hasMap && (
            <button onClick={() => onViewMap(key)} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-sm text-night hover:border-night">
              <MapPin className="size-4" aria-hidden /> {c.viewLocation}
            </button>
          )}
          <Link href={entry.type === "post" && entry.destinationId ? `/destinations/${entry.destinationId}` : v.href} className="ml-auto inline-flex h-9 items-center gap-1 text-sm font-medium text-night underline decoration-line underline-offset-4 hover:decoration-signal">
            {entry.type === "post" && entry.destinationId ? destinationById[entry.destinationId]?.name[locale] : c.open} <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      </div>
      <CommentsSheet itemKey={key} seed={seed} open={open} onClose={() => setOpen(false)} title={v.title || v.caption.slice(0, 60)} />
    </article>
  );
}

/** Stories get a magazine cover treatment in the feed. */
function StoryCard({ entry, why }: { entry: Extract<FeedEntry, { type: "story" }>; why: string }) {
  const c = useCopy(exploreCopy);
  const { t, locale } = useI18n();
  const s = entry.story;
  const stops = s.route.stops.map((x) => destinationById[x.destinationId]?.name[locale]).filter(Boolean);
  return (
    <article className="overflow-hidden bg-pine text-white shadow-lift sm:rounded-md">
      <Link href={`/stories/${s.id}`} className="group block">
        <div className="relative aspect-[4/5] sm:aspect-[5/6]">
          <Photo id={s.cover} alt={s.title[locale]} className="absolute inset-0" imgClassName="transition-transform duration-[1.2s] group-hover:scale-[1.03]" sizes="(max-width: 640px) 100vw, 600px" credit="overlay" creditLabel={t.photo.by} />
          <div className="absolute inset-0 bg-gradient-to-t from-shade via-shade/40 to-shade/5" aria-hidden />
          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
            <span className="meta rounded-full bg-paper/90 px-2.5 py-1 text-night">{c.kinds.story}</span>
            {why && <span className="meta text-white/80">{why}</span>}
          </div>
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
            <p className="meta text-sand">{c.minRead(s.minutes)}</p>
            <h2 className="mt-2 font-serif text-4xl leading-[1.02] sm:text-5xl">{s.title[locale]}</h2>
            <p className="mt-3 max-w-md text-white/85">{s.dek[locale]}</p>
            <p className="meta mt-4 text-white/60">{stops.join(" — ")}</p>
          </div>
        </div>
      </Link>
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <AuthorRow userId={s.authorId} tone="light" sub={relTime(s.createdAt, locale)} />
        <div className="flex items-center">
          <ShareButton item={entry.ref} tone="light" />
          <SaveButton item={entry.ref} tone="light" />
        </div>
      </div>
    </article>
  );
}

function JourneyCard({ entry, why, onViewMap }: { entry: Extract<FeedEntry, { type: "journey" }>; why: string; onViewMap: (key: string) => void }) {
  const c = useCopy(exploreCopy);
  const { t, locale } = useI18n();
  const j = entry.journey;
  const nights = j.stops.reduce((a, s) => a + s.nights, 0);
  return (
    <article className="overflow-hidden border border-line bg-paper shadow-soft sm:rounded-md">
      <Link href={`/journeys/${j.id}`} className="group grid sm:grid-cols-[1.1fr_1fr]">
        <div className="relative aspect-[4/3] sm:aspect-auto sm:min-h-[300px]">
          <Photo id={j.cover} alt={j.title[locale]} className="absolute inset-0" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 640px) 100vw, 320px" credit="overlay" creditLabel={t.photo.by} />
        </div>
        <div className="flex flex-col p-5">
          <p className="meta text-signal">{c.kinds.journey}{why ? ` · ${why}` : ""}</p>
          <h2 className="mt-2 font-serif text-3xl leading-tight text-night group-hover:text-signal">{j.title[locale]}</h2>
          <p className="mt-2 line-clamp-3 text-sm text-ink/80">{j.intro[locale]}</p>
          <ol className="mt-4 space-y-0">
            {j.stops.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2.5 text-sm text-night">
                <span className="relative flex w-3 justify-center self-stretch" aria-hidden>
                  {i > 0 && <span className="absolute top-0 h-1/2 w-0.5 bg-night/70" />}
                  {i < j.stops.length - 1 && <span className="absolute bottom-0 h-1/2 w-0.5 bg-night/70" />}
                  <span className={cn("relative mt-[7px] size-2.5 rounded-full border-2 border-night", i === j.stops.length - 1 ? "bg-rail" : "bg-paper")} />
                </span>
                <span className="py-0.5">{destinationById[s.id]?.name[locale]}</span>
              </li>
            ))}
          </ol>
          <p className="meta mt-4 text-muted">{c.nightsTotal(nights)} · {c.stopsCount(j.stops.length)}</p>
          <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-night">{c.openJourney} <ArrowRight className="size-3.5" aria-hidden /></span>
        </div>
      </Link>
      <div className="border-t border-line px-4 py-2">
        <button onClick={() => onViewMap(entry.key)} className="inline-flex h-9 items-center gap-1.5 text-sm text-night hover:text-signal"><MapPin className="size-4" aria-hidden /> {c.viewLocation}</button>
      </div>
    </article>
  );
}
