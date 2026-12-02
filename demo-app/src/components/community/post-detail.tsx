"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { useHydrated } from "@/features/demo/store";
import { userById } from "@/features/demo/content/users";
import { Photo } from "@/components/ui/photo";
import { communityCopy } from "./copy";
import { CommentsList } from "./bits";
import { PostCard } from "./post-card";
import { SideRails } from "./feed";
import { useAllPosts, usePostComments } from "./use-feed";

export function PostDetail({ id }: { id: string }) {
  const c = useCopy(communityCopy);
  const { locale } = useI18n();
  const hydrated = useHydrated();
  const all = useAllPosts();
  const post = all.find((p) => p.id === id) ?? null;
  const related = useMemo(() => {
    if (!post) return [];
    const score = (q: typeof post) =>
      (q.destinationId && q.destinationId === post.destinationId ? 3 : 0) + (q.authorId === post.authorId ? 2 : 0) + q.topics.filter((x) => post.topics.includes(x) && x !== "foryou").length;
    return all.filter((q) => q.id !== post.id).map((q) => ({ q, s: score(q) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 4).map((x) => x.q);
  }, [all, post]);

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-12 px-4 pb-16 pt-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="mx-auto w-full max-w-2xl lg:mx-0">
        <Link href="/community" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-night"><ArrowLeft className="size-4" aria-hidden /> {c.back}</Link>
        {!post ? (
          <p className="py-16 text-muted">{hydrated ? c.notFound : ""}</p>
        ) : (
          <>
            <div className="mt-6"><PostCard post={post} detail /></div>
            <Comments id={post.id} />
            {related.length > 0 && (
              <section aria-labelledby="rel-h" className="mt-12">
                <h2 id="rel-h" className="font-serif text-2xl text-night">{c.related}</h2>
                <ul className="mt-4 grid grid-cols-2 gap-4">
                  {related.map((q) => (
                    <li key={q.id}>
                      <Link href={`/community/p/${q.id}`} className="group block">
                        <span className="relative block aspect-[4/3] overflow-hidden rounded-sm border border-line">
                          {q.photos[0] ? <Photo id={q.photos[0]} alt="" className="absolute inset-0" sizes="300px" /> : <span className="absolute inset-0 p-3 font-serif text-night">{q.caption[locale].slice(0, 90)}</span>}
                        </span>
                        <span className="mt-2 block text-sm text-night group-hover:text-signal">{userById[q.authorId]?.name ?? c.you}</span>
                        <span className="line-clamp-2 text-xs text-muted">{q.caption[locale]}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
      <SideRails className="hidden lg:block" />
    </div>
  );
}

function Comments({ id }: { id: string }) {
  const c = useCopy(communityCopy);
  const all = useAllPosts();
  const post = all.find((p) => p.id === id)!;
  const n = usePostComments(post).length;
  return (
    <section aria-labelledby="cm-h" className="mt-8">
      <h2 id="cm-h" className="font-serif text-2xl text-night">{c.comments(n)}</h2>
      <div className="mt-4"><CommentsList post={post} /></div>
    </section>
  );
}
