"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Send, Trash2, UserCheck, UserPlus } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy, type L10n } from "@/i18n/copy";
import { demo, useDemo } from "@/features/demo/store";
import { userById, ME } from "@/features/demo/content/users";
import { tripFromRoute } from "@/features/demo/add-to-trip";
import type { Post, UserId } from "@/features/demo/types";
import { destinationById } from "@/features/destinations/data";
import { getLeg } from "@/features/rail/engine";
import { toast } from "@/features/ui/toast";
import { Dialog } from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/avatar";
import { StatusTag } from "@/components/ui/status-tag";
import { cn } from "@/lib/utils";
import { communityCopy } from "./copy";
import { timeAgo, useFollowing, usePostComments } from "./use-feed";

// ── Follow ──────────────────────────────────────────────────────────────
export function FollowButton({ userId, className, size = "sm" }: { userId: UserId; className?: string; size?: "sm" | "md" }) {
  const c = useCopy(communityCopy);
  const on = useFollowing(userId);
  const u = userById[userId];
  if (!u || userId === ME) return null;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const now = demo.toggleFollow(userId);
        toast(now ? c.followed(u.name) : c.unfollowed(u.name));
      }}
      className={cn(
        "relative inline-flex shrink-0 items-center gap-1.5 rounded-full border text-sm transition-colors",
        size === "md" ? "h-10 px-5" : "h-8 px-3",
        on ? "border-line text-muted hover:border-night hover:text-night" : "border-night/40 text-night hover:border-night hover:bg-surface",
        className,
      )}
    >
      {on ? <UserCheck className="size-3.5" aria-hidden /> : <UserPlus className="size-3.5" aria-hidden />}
      {on ? c.following : c.follow}
      <span className="sr-only"> {u.name}</span>
    </button>
  );
}

// ── Author line ─────────────────────────────────────────────────────────
export function AuthorLine({ userId, at, extra, light }: { userId: UserId; at: string; extra?: React.ReactNode; light?: boolean }) {
  const c = useCopy(communityCopy);
  const { locale } = useI18n();
  const profileName = useDemo((s) => s.profile.name);
  const handle = useDemo((s) => s.profile.handle);
  const u = userById[userId];
  const name = userId === ME ? profileName : u?.name ?? "?";
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar userId={userId} size={38} link name={name} />
      <div className="min-w-0 leading-tight">
        <Link href={`/community/u/${userId}`} className={cn("block truncate font-medium hover:underline", light ? "text-white" : "text-night")}>
          {name}{userId === ME && <span className="ml-1.5 text-xs font-normal text-muted">({c.you})</span>}
        </Link>
        <p className={cn("truncate text-xs", light ? "text-white/70" : "text-muted")}>
          @{userId === ME ? handle : u?.handle} · <time dateTime={at}>{timeAgo(at, locale)}</time>{extra}
        </p>
      </div>
    </div>
  );
}

// ── Shared route ────────────────────────────────────────────────────────
type SharedRoute = NonNullable<Post["route"]>;

export function RouteLine({ route, className }: { route: SharedRoute; className?: string }) {
  const c = useCopy(communityCopy);
  const { locale } = useI18n();
  const ids = [route.originId, ...route.stops.map((s) => s.destinationId)].filter((id) => destinationById[id]);
  const nights = route.stops.reduce((s, x) => s + x.nights, 0);
  return (
    <div className={className}>
      <div className="-mx-1 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
        <ol className="flex min-w-max items-start">
          {ids.map((id, i) => {
            const d = destinationById[id];
            const stop = i === 0 ? null : route.stops.find((s) => s.destinationId === id);
            const leg = i > 0 ? getLeg(ids[i - 1], id) : null;
            const h = leg ? Math.round(((leg.minutes[0] + leg.minutes[1]) / 2 / 60) * 2) / 2 : 0;
            return (
              <Fragment key={id + i}>
                {leg && (
                  <li className="flex w-16 flex-col items-center pt-[7px] sm:w-20" aria-hidden>
                    <span className={cn("h-0.5 w-full", leg.status === "estimated" ? "border-t-2 border-dashed border-muted" : "bg-rail")} />
                    <span className="mt-1.5 font-mono text-[10px] text-muted">≈{h} h</span>
                  </li>
                )}
                <li className="flex w-[84px] flex-col items-center text-center">
                  <span className={cn("size-4 rounded-full border-[3px]", i === 0 ? "border-night bg-paper" : i === ids.length - 1 ? "border-rail bg-rail" : "border-night bg-night")} aria-hidden />
                  <Link href={`/destinations/${id}`} className="mt-2 text-sm leading-tight text-night hover:underline">{d.name[locale]}</Link>
                  {stop && <span className="meta mt-0.5 text-muted">{c.nights(stop.nights)}</span>}
                </li>
              </Fragment>
            );
          })}
        </ol>
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <span>{c.totalNights(nights, route.stops.length)}</span>
        <StatusTag status="indicative" />
        <span className="hidden sm:inline">{c.indicative}</span>
      </p>
    </div>
  );
}

export function CopyRouteButton({ route, name, className }: { route: SharedRoute; name: L10n; className?: string }) {
  const c = useCopy(communityCopy);
  const { locale } = useI18n();
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const t = tripFromRoute({ name: name[locale], originId: route.originId, stops: route.stops, locale });
        toast(c.routeCopied(t.name), { actionLabel: c.openTrip, action: () => router.push(`/trips/${t.id}`) });
      }}
      className={cn("inline-flex h-10 items-center gap-2 rounded-full bg-rail px-4 text-sm font-medium text-white hover:bg-rail-dark", className)}
    >
      <Copy className="size-4" aria-hidden /> {c.copyRoute}
    </button>
  );
}

// ── Comments ────────────────────────────────────────────────────────────
export function CommentsList({ post, autoFocus }: { post: Post; autoFocus?: boolean }) {
  const c = useCopy(communityCopy);
  const { locale } = useI18n();
  const comments = usePostComments(post);
  const profileName = useDemo((s) => s.profile.name);
  const [text, setText] = useState("");
  const key = `post:${post.id}`;
  return (
    <div>
      {comments.length === 0 ? (
        <p className="text-sm text-muted">{c.noComments}</p>
      ) : (
        <ul className="space-y-4">
          {comments.map((cm) => (
            <li key={cm.id} className="flex gap-3">
              <Avatar userId={cm.authorId} size={30} link name={cm.authorId === ME ? profileName : undefined} />
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <Link href={`/community/u/${cm.authorId}`} className="font-medium text-night hover:underline">{cm.authorId === ME ? profileName : userById[cm.authorId]?.name}</Link>{" "}
                  <span className="text-xs text-muted">{timeAgo(cm.createdAt, locale)}</span>
                </p>
                <p className="mt-0.5 whitespace-pre-line text-sm text-ink">{cm.text}</p>
              </div>
              {cm.authorId === ME && !post.comments.some((x) => x.id === cm.id) && (
                <button onClick={() => demo.removeComment(key, cm.id)} className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-surface hover:text-signal" aria-label={c.deleteComment}>
                  <Trash2 className="size-3.5" aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-5 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (demo.addComment(key, text)) setText("");
        }}
      >
        <label className="sr-only" htmlFor={`cm-${post.id}`}>{c.comment}</label>
        <input
          id={`cm-${post.id}`}
          autoFocus={autoFocus}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={600}
          placeholder={c.commentPh}
          className="min-w-0 flex-1 rounded-full border border-line bg-surface px-4 py-2.5 text-sm text-night outline-none placeholder:text-muted focus:border-night"
        />
        <button disabled={!text.trim()} className="inline-flex items-center gap-1.5 rounded-full bg-night px-4 text-sm text-deep disabled:opacity-40" aria-label={c.send}>
          <Send className="size-4" aria-hidden /> <span className="hidden sm:inline">{c.send}</span>
        </button>
      </form>
    </div>
  );
}

export function CommentsSheet({ post, open, onClose }: { post: Post; open: boolean; onClose: () => void }) {
  const c = useCopy(communityCopy);
  const count = usePostComments(post).length;
  return (
    <Dialog open={open} onClose={onClose} title={c.comments(count)} size="md">
      <CommentsList post={post} autoFocus />
    </Dialog>
  );
}
