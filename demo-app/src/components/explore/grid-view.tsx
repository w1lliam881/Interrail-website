"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { useDemo } from "@/features/demo/store";
import type { Ranked } from "@/features/explore/feed";
import { AddToTripButton, SaveButton } from "@/components/actions/item-actions";
import { Photo } from "@/components/ui/photo";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { ClipMedia, entryView, reasonText } from "./entry";
import { exploreCopy } from "./copy";

const ASPECTS = ["aspect-[3/4]", "aspect-[4/5]", "aspect-square", "aspect-[2/3]", "aspect-[4/3]", "aspect-[3/4]", "aspect-[5/6]"];

/** Pinterest-style masonry with varied aspect ratios; hover (or focus) reveals Save and Add to trip. */
export function GridView({ items }: { items: Ranked[] }) {
  return (
    <ul className="columns-2 gap-3 sm:gap-4 md:columns-3 xl:columns-4">
      {items.map((r, i) => <GridTile key={r.entry.key} r={r} i={i} />)}
    </ul>
  );
}

function GridTile({ r, i }: { r: Ranked; i: number }) {
  const c = useCopy(exploreCopy);
  const { t, locale } = useI18n();
  const e = r.entry;
  const v = entryView(e, locale, c);
  const liked = useDemo((s) => s.likes.includes(e.key));
  const aspect = e.type === "story" ? "aspect-[2/3]" : e.type === "journey" ? "aspect-[4/3]" : ASPECTS[(i * 5 + e.key.length) % ASPECTS.length];
  const why = reasonText(r.reason, c, t.tags, locale);
  const isClip = e.type === "post" && e.post.kind === "clip" && e.post.photos.length > 1;
  return (
    <li className="mb-3 break-inside-avoid sm:mb-4">
      <div className="group relative overflow-hidden rounded-sm border border-line bg-paper transition-colors hover:border-night/30">
        <Link href={v.href} className="block" aria-label={`${v.kindLabel}: ${v.title || v.caption.slice(0, 60)}`}>
          {isClip ? (
            <ClipMedia photos={e.post.photos} alt="" className={aspect} sizes="(max-width: 768px) 50vw, 25vw" />
          ) : (
            <Photo id={v.photo} alt="" className={cn("relative", aspect)} imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" sizes="(max-width: 768px) 50vw, 25vw" />
          )}
          {(e.type === "story" || e.type === "journey") && (
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-shade/90 via-shade/30 to-transparent p-3 text-white sm:p-4">
              <p className="text-xs text-sand">{v.kindLabel}</p>
              <p className="mt-1 font-serif text-xl leading-tight sm:text-2xl">{v.title}</p>
            </div>
          )}
        </Link>
        {/* Hover actions (always visible on touch screens) */}
        {e.ref && (
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-1 bg-gradient-to-b from-shade/55 to-transparent p-1.5 opacity-100 transition-opacity duration-200 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
            <AddToTripButton item={e.ref} tone="light" label={false} className="size-9 bg-shade/30 backdrop-blur" />
            <SaveButton item={e.ref} tone="light" className="size-9 bg-shade/30 backdrop-blur" />
          </div>
        )}
        {e.type !== "story" && e.type !== "journey" && (
          <div className="px-3 pb-3 pt-2.5">
            <p className="truncate text-xs text-signal">{v.kindLabel}</p>
            {v.title ? <p className="mt-0.5 font-serif text-lg leading-snug text-night">{v.title}</p> : null}
            {e.type === "post" ? (
              <div className="mt-1.5 flex items-center gap-2">
                <Avatar userId={e.post.authorId} size={20} />
                <p className="line-clamp-2 text-xs text-ink/80">{v.caption}</p>
              </div>
            ) : (
              <p className="truncate text-xs text-muted">{v.sub}</p>
            )}
            {(why || liked) && (
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-forest">
                {liked && <Heart className="size-3 text-rail" fill="currentColor" aria-hidden />}
                {why}
              </p>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
