"use client";

import Link from "next/link";
import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { useDemo } from "@/features/demo/store";
import { stories } from "@/features/demo/content/stories";
import { userById, users, ME } from "@/features/demo/content/users";
import { destinationById } from "@/features/destinations/data";
import { Avatar } from "@/components/ui/avatar";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { communityCopy } from "./copy";
import { Composer } from "./composer";
import { FollowButton } from "./bits";
import { PostCard, StoryCard } from "./post-card";
import { useAllPosts, useFeed } from "./use-feed";

type Filter = "foryou" | "following" | "routes" | "gems";
const FILTERS: Filter[] = ["foryou", "following", "routes", "gems"];

export function CommunityFeed() {
  const c = useCopy(communityCopy);
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const f = sp.get("filter") as Filter | null;
  const filter: Filter = f && FILTERS.includes(f) ? f : "foryou";
  const follows = useDemo((s) => s.follows);
  const feed = useFeed();
  const items = useMemo(
    () =>
      feed.filter((it) => {
        if (filter === "foryou") return true;
        if (it.type === "story") return filter === "routes" || (filter === "following" && follows.includes(it.story.authorId));
        const p = it.post;
        if (filter === "following") return follows.includes(p.authorId) || p.authorId === ME;
        if (filter === "routes") return !!p.route;
        return p.kind === "gem" || !!p.gemId || p.topics.includes("gems");
      }),
    [feed, filter, follows],
  );

  return (
    <div className="pb-16">
      <header className="relative overflow-hidden border-b border-line">
        <Photo id="hero-landwasser" alt="" className="absolute inset-0" sizes="100vw" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-shade via-shade/70 to-shade/30" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-16 sm:px-8 md:pb-12 md:pt-24">
          <p className="meta text-sand">{c.eyebrow}</p>
          <h1 className="mt-3 max-w-3xl font-serif text-[clamp(2.2rem,6vw,4.5rem)] leading-[1] text-white">{c.title}</h1>
          <p className="mt-4 max-w-xl text-white/80">{c.lead}</p>
          <p className="meta mt-5 text-white/60">{c.fictional}</p>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="mx-auto w-full max-w-2xl lg:mx-0">
          <nav className="sticky top-16 z-20 -mx-4 border-b border-line bg-deep/95 px-4 backdrop-blur sm:mx-0 sm:px-0" aria-label={c.filtersLabel}>
            <ul className="flex gap-6 overflow-x-auto [scrollbar-width:none]">
              {FILTERS.map((x) => (
                <li key={x}>
                  <button
                    onClick={() => router.replace(x === "foryou" ? pathname : `${pathname}?filter=${x}`, { scroll: false })}
                    aria-pressed={filter === x}
                    className={cn("relative h-12 shrink-0 text-sm transition-colors", filter === x ? "font-medium text-night" : "text-muted hover:text-night")}
                  >
                    {c.filters[x]}
                    {filter === x && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-rail" aria-hidden />}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <Composer />
          {items.length === 0 ? (
            <p className="py-12 text-muted">{filter === "following" ? c.emptyFollowing : c.empty}</p>
          ) : (
            items.map((it) => (it.type === "post" ? <PostCard key={it.post.id} post={it.post} /> : <StoryCard key={it.story.id} story={it.story} />))
          )}
        </div>
        <SideRails className="hidden lg:block" />
      </div>
      <SideRails className="mx-auto mt-4 max-w-2xl px-4 sm:px-8 lg:hidden" compact />
    </div>
  );
}

export function SideRails({ className, compact }: { className?: string; compact?: boolean }) {
  const c = useCopy(communityCopy);
  const { locale } = useI18n();
  const follows = useDemo((s) => s.follows);
  const posts = useAllPosts();
  const suggested = useMemo(() => users.filter((u) => u.id !== ME && !follows.includes(u.id)).sort((a, b) => b.followers - a.followers).slice(0, 5), [follows]);
  const trending = useMemo(() => {
    const score = new Map<string, number>();
    const bump = (id: string | undefined, n: number) => id && destinationById[id] && score.set(id, (score.get(id) ?? 0) + n);
    posts.forEach((p) => { bump(p.destinationId, 3 + p.likes / 500); p.route?.stops.forEach((s) => bump(s.destinationId, 1)); });
    stories.forEach((s) => s.route.stops.forEach((x) => bump(x.destinationId, 1.5)));
    users.forEach((u) => u.recommends.forEach((r) => r.startsWith("dest:") && bump(r.slice(5), 1)));
    return [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, s]) => ({ id, s }));
  }, [posts]);
  const routes = useMemo(
    () => [
      ...posts.filter((p) => p.route).map((p) => ({ key: p.id, href: `/community/p/${p.id}`, title: p.route!.name[locale], by: p.authorId, n: p.route!.stops.length })),
      ...stories.map((s) => ({ key: s.id, href: `/stories/${s.id}`, title: s.title[locale], by: s.authorId, n: s.route.stops.length })),
    ].slice(0, 5),
    [posts, locale],
  );

  return (
    <aside className={cn("space-y-10 pt-8", className)}>
      {suggested.length > 0 && (
        <section aria-labelledby="rail-sugg">
          <h2 id="rail-sugg" className="meta text-muted">{c.suggested}</h2>
          <ul className={cn("mt-3", compact ? "-mx-4 flex gap-3 overflow-x-auto px-4 pb-2" : "divide-y divide-line")}>
            {suggested.map((u) => (
              <li key={u.id} className={cn(compact ? "w-40 shrink-0 rounded-md border border-line p-3 text-center" : "flex items-center gap-3 py-3")}>
                <Avatar userId={u.id} size={compact ? 48 : 36} link className={compact ? "mx-auto" : ""} />
                <div className={cn("min-w-0", compact ? "mt-2" : "flex-1")}>
                  <Link href={`/community/u/${u.id}`} className="block truncate text-sm font-medium text-night hover:underline">{u.name}</Link>
                  <p className="truncate text-xs text-muted">{destinationById[u.homeCity]?.name[locale] ?? u.cc} · {u.countries.length} {c.countries.toLowerCase()}</p>
                </div>
                <FollowButton userId={u.id} className={compact ? "mt-2" : ""} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="rail-trend">
        <h2 id="rail-trend" className="meta text-muted">{c.trending}</h2>
        <ol className="mt-3 space-y-3">
          {trending.map(({ id }, i) => (
            <li key={id}>
              <Link href={`/destinations/${id}`} className="group flex items-center gap-3">
                <span className="w-5 font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                <span className="relative size-12 shrink-0 overflow-hidden rounded-sm"><Photo id={id} alt="" className="absolute inset-0" sizes="48px" /></span>
                <span className="min-w-0">
                  <span className="block truncate font-serif text-lg leading-tight text-night group-hover:text-signal">{destinationById[id].name[locale]}</span>
                  <span className="block text-xs text-muted">{destinationById[id].country[locale]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
      {routes.length > 0 && (
        <section aria-labelledby="rail-routes">
          <h2 id="rail-routes" className="meta text-muted">{c.activeRoutes}</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {routes.map((r) => (
              <li key={r.key}>
                <Link href={r.href} className="group flex items-center justify-between gap-3 py-3">
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-night group-hover:text-signal">{r.title}</span>
                    <span className="block text-xs text-muted">{userById[r.by]?.name} · {r.n} {locale === "sv" ? "stopp" : "stops"}</span>
                  </span>
                  <span className="text-signal" aria-hidden>→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  );
}
