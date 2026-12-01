"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Gem as GemIcon, MapPin, MessageCircle, Play, Trash2 } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { demo, useDemo } from "@/features/demo/store";
import { gemById } from "@/features/demo/content/gems";
import { userById, ME } from "@/features/demo/content/users";
import type { Post, Story } from "@/features/demo/types";
import { destinationById } from "@/features/destinations/data";
import { toast } from "@/features/ui/toast";
import { AddToTripButton, LikeButton, SaveButton, ShareButton } from "@/components/actions/item-actions";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { communityCopy } from "./copy";
import { AuthorLine, CommentsSheet, CopyRouteButton, FollowButton, RouteLine } from "./bits";
import { timeAgo, usePostComments } from "./use-feed";

export function PostCard({ post, detail = false }: { post: Post; detail?: boolean }) {
  const c = useCopy(communityCopy);
  const { locale } = useI18n();
  const [comments, setComments] = useState(false);
  const count = usePostComments(post).length;
  const following = useDemo((s) => s.follows.includes(post.authorId));
  const dest = post.destinationId ? destinationById[post.destinationId] : null;
  const gem = post.gemId ? gemById[post.gemId] : null;
  const mine = post.authorId === ME;
  const textKind = post.kind === "tip" || post.kind === "update" || post.kind === "memory";
  const caption = post.caption[locale];
  const ref = { kind: "post" as const, id: post.id };
  const tripItem = gem ? { kind: "gem" as const, id: gem.id } : dest ? { kind: "destination" as const, id: dest.id } : null;

  const remove = () => {
    demo.removePost(post.id);
    toast(c.postDeleted, { actionLabel: c.undo, action: () => restorePost(post) });
  };

  return (
    <article className={cn("border-b border-line", detail ? "pb-8" : "py-8")} aria-labelledby={`post-${post.id}-by`}>
      <header className="flex items-center justify-between gap-3">
        <div id={`post-${post.id}-by`} className="min-w-0">
          <AuthorLine userId={post.authorId} at={post.createdAt} />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="meta hidden text-sand sm:inline">{c.kinds[post.kind]}</span>
          {!mine && !following && <FollowButton userId={post.authorId} />}
          {mine && (
            <button onClick={remove} className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-signal" aria-label={c.deletePost}>
              <Trash2 className="size-4" aria-hidden />
            </button>
          )}
        </div>
      </header>

      {/* Body – each kind has its own layout */}
      <div className="mt-4">
        {textKind ? (
          <TextBody post={post} />
        ) : post.kind === "clip" ? (
          <Clip post={post} />
        ) : post.kind === "route" && post.route ? (
          <div className="rounded-md border border-line bg-paper p-4 sm:p-5">
            <p className="meta text-sand">{c.kinds.route}</p>
            <h3 className="mt-1 font-serif text-2xl text-night">{post.route.name[locale]}</h3>
            <RouteLine route={post.route} className="mt-4" />
            {post.photos.length > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-1.5">
                {post.photos.slice(0, 3).map((p) => (
                  <div key={p} className="relative aspect-[4/3] overflow-hidden rounded-sm"><Photo id={p} alt="" className="absolute inset-0" sizes="200px" /></div>
                ))}
              </div>
            )}
            <CopyRouteButton route={post.route} name={post.route.name} className="mt-4" />
          </div>
        ) : post.kind === "gem" && gem ? (
          <Link href={`/gems/${gem.id}`} className="group relative block aspect-[16/10] overflow-hidden rounded-sm">
            <Photo id={post.photos[0] ?? gem.photo} alt={gem.name[locale]} className="absolute inset-0" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" />
            <div className="absolute inset-0 bg-gradient-to-t from-shade via-shade/30 to-transparent" aria-hidden />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="meta flex items-center gap-1.5 text-sand"><GemIcon className="size-3.5" aria-hidden /> Hidden Gem · {destinationById[gem.destinationId]?.name[locale]}</p>
              <p className="mt-1 font-serif text-3xl leading-tight text-white">{gem.name[locale]}</p>
            </div>
          </Link>
        ) : (
          <Photos ids={post.photos} alt={dest?.name[locale] ?? ""} />
        )}
      </div>

      {!textKind && caption && <p className={cn("mt-4 whitespace-pre-line text-ink", detail && "text-lg")}>{caption}</p>}

      {(dest || gem) && (
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {dest && <Link href={`/destinations/${dest.id}`} className="inline-flex items-center gap-1 text-signal hover:underline"><MapPin className="size-3.5" aria-hidden /> {dest.name[locale]}, {dest.country[locale]}</Link>}
          {gem && post.kind !== "gem" && <Link href={`/gems/${gem.id}`} className="inline-flex items-center gap-1 text-signal hover:underline"><GemIcon className="size-3.5" aria-hidden /> {gem.name[locale]}</Link>}
        </p>
      )}

      <footer className="-ml-2 mt-3 flex flex-wrap items-center gap-0.5">
        <LikeButton itemKey={`post:${post.id}`} base={post.likes} />
        <button onClick={() => setComments(true)} className="inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-night hover:bg-surface" aria-label={`${c.comment} · ${c.comments(count)}`}>
          <MessageCircle className="size-5" aria-hidden /> <span className="font-mono text-xs">{count}</span>
        </button>
        <SaveButton item={ref} />
        <ShareButton item={ref} />
        {tripItem && <AddToTripButton item={tripItem} label={false} />}
        {!detail && (
          <Link href={`/community/p/${post.id}`} className="ml-auto inline-flex h-10 items-center gap-1 px-2 text-sm text-muted hover:text-night">
            {c.openPost} <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        )}
      </footer>
      <CommentsSheet post={post} open={comments} onClose={() => setComments(false)} />
    </article>
  );
}

function restorePost(p: Post) {
  // Re-publishes the visitor's own deleted post (Undo).
  const { kind, photos, caption, destinationId, gemId, route, topics } = p;
  demo.addPost({ kind, photos, caption, destinationId, gemId, route, topics });
}

function TextBody({ post }: { post: Post }) {
  const { locale } = useI18n();
  const photo = post.photos[0];
  return (
    <div className={cn("grid gap-5", photo && "sm:grid-cols-[1fr_200px]")}>
      <blockquote className="border-l-2 border-rail pl-5 font-serif text-[1.35rem] leading-snug text-night md:text-2xl">
        {post.caption[locale]}
      </blockquote>
      {photo && (
        <div className="relative aspect-[4/3] overflow-hidden rounded-sm sm:aspect-[3/4]"><Photo id={photo} alt="" className="absolute inset-0" sizes="200px" /></div>
      )}
    </div>
  );
}

function Photos({ ids, alt }: { ids: string[]; alt: string }) {
  if (!ids.length) return null;
  if (ids.length === 1)
    return <div className="relative aspect-[4/3] overflow-hidden rounded-sm"><Photo id={ids[0]} alt={alt} className="absolute inset-0" sizes="(max-width: 768px) 100vw, 640px" /></div>;
  return (
    <div className="grid aspect-[16/10] grid-cols-3 grid-rows-2 gap-1.5">
      <div className="relative col-span-2 row-span-2 overflow-hidden rounded-sm"><Photo id={ids[0]} alt={alt} className="absolute inset-0" sizes="(max-width: 768px) 66vw, 430px" /></div>
      {ids.slice(1, 3).map((id, i) => (
        <div key={id} className={cn("relative overflow-hidden rounded-sm", ids.length === 2 && "row-span-2")}>
          <Photo id={id} alt="" className="absolute inset-0" sizes="220px" />
          {i === 1 && ids.length > 3 && <span className="absolute inset-0 grid place-items-center bg-shade/55 font-mono text-white">+{ids.length - 3}</span>}
        </div>
      ))}
    </div>
  );
}

/** Simulated short video: a slow pan across the post's photos (no real video is loaded). */
function Clip({ post }: { post: Post }) {
  const c = useCopy(communityCopy);
  const { locale } = useI18n();
  const [i, setI] = useState(0);
  const n = post.photos.length;
  useEffect(() => {
    if (n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 4500);
    return () => clearInterval(t);
  }, [n]);
  const dest = post.destinationId ? destinationById[post.destinationId] : null;
  return (
    <div className="relative mx-auto aspect-[4/5] max-h-[600px] overflow-hidden rounded-sm bg-shade sm:aspect-[16/11]" role="img" aria-label={`${c.clip}${dest ? ` · ${dest.name[locale]}` : ""}`}>
      {post.photos.map((p, k) => (
        <div key={p} className={cn("otr-clip absolute inset-0 transition-opacity duration-1000", k === i ? "opacity-100" : "opacity-0")} aria-hidden>
          <Photo id={p} alt="" className="absolute inset-0" sizes="(max-width: 768px) 100vw, 640px" />
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-shade/80 via-transparent to-shade/30" aria-hidden />
      <p className="meta absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-sm bg-shade/60 px-2 py-1 text-white"><Play className="size-3" fill="currentColor" aria-hidden /> {c.clip}</p>
      {n > 1 && (
        <div className="absolute inset-x-4 bottom-4 flex gap-1" aria-hidden>
          {post.photos.map((p, k) => <span key={p} className={cn("h-0.5 flex-1 rounded-full", k <= i ? "bg-white" : "bg-white/30")} />)}
        </div>
      )}
    </div>
  );
}

export function StoryCard({ story }: { story: Story }) {
  const c = useCopy(communityCopy);
  const { locale } = useI18n();
  const u = userById[story.authorId];
  return (
    <article className="border-b border-line py-8">
      <Link href={`/stories/${story.id}`} className="group block">
        <div className="relative aspect-[16/9] overflow-hidden rounded-sm">
          <Photo id={story.cover} alt="" className="absolute inset-0" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 768px) 100vw, 640px" />
          <div className="absolute inset-0 bg-gradient-to-t from-shade via-shade/35 to-transparent" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 p-5 md:p-7">
            <p className="meta text-sand">{c.kinds.story} · {c.minRead(story.minutes)}</p>
            <h3 className="mt-2 font-serif text-3xl leading-tight text-white md:text-4xl">{story.title[locale]}</h3>
            <p className="mt-2 max-w-xl text-sm text-white/80">{story.dek[locale]}</p>
          </div>
        </div>
      </Link>
      <div className="mt-3 flex items-center justify-between gap-3 text-sm">
        <span className="text-muted">{u?.name} · {timeAgo(story.createdAt, locale)}</span>
        <div className="flex items-center">
          <LikeButton itemKey={`story:${story.id}`} base={Math.round(story.minutes * 97)} />
          <SaveButton item={{ kind: "story", id: story.id }} />
          <Link href={`/stories/${story.id}`} className="ml-2 inline-flex items-center gap-1 text-signal hover:underline">{c.readStory} <ArrowUpRight className="size-4" aria-hidden /></Link>
        </div>
      </div>
    </article>
  );
}
