"use client";

import { useMemo } from "react";
import type { Locale } from "@/i18n/provider";
import { posts as seedPosts } from "@/features/demo/content/posts";
import { stories } from "@/features/demo/content/stories";
import { userById, users, ME } from "@/features/demo/content/users";
import { demo, useDemo } from "@/features/demo/store";
import type { Comment, Post, Story, UserId } from "@/features/demo/types";

export type FeedItem = { type: "post"; post: Post; at: string } | { type: "story"; story: Story; at: string };

/** Seed posts + the visitor's own posts, newest first. */
export function useAllPosts(): Post[] {
  const mine = useDemo((s) => s.myPosts);
  return useMemo(() => [...mine, ...seedPosts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [mine]);
}

export function useFeed(): FeedItem[] {
  const all = useAllPosts();
  return useMemo(
    () =>
      [
        ...all.map((p) => ({ type: "post" as const, post: p, at: p.createdAt })),
        ...stories.map((s) => ({ type: "story" as const, story: s, at: s.createdAt })),
      ].sort((a, b) => b.at.localeCompare(a.at)),
    [all],
  );
}

/** Seed comments + the visitor's comments for a post. */
export function usePostComments(post: Post): Comment[] {
  const key = `post:${post.id}`;
  const extra = useDemo((s) => s.comments[key]);
  return useMemo(() => [...post.comments, ...(extra ?? [])], [post.comments, extra]);
}

export function useFollowing(id: UserId) {
  return useDemo((s) => s.follows.includes(id));
}

/** Follower count: the fictional base number, plus one when the visitor follows. */
export function useFollowerCount(id: UserId) {
  const on = useFollowing(id);
  const base = userById[id]?.followers ?? 0;
  return base + (on ? 1 : 0);
}

export function displayName(id: UserId, profileName: string) {
  return id === ME ? profileName : userById[id]?.name ?? "?";
}

export function timeAgo(iso: string, locale: Locale) {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale === "sv" ? "sv-SE" : "en-GB", { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), "day");
  return rtf.format(Math.round(diff / (86400 * 30)), "month");
}

export const others = users.filter((u) => u.id !== ME);

const LIKERS = ["maja", "leo", "sofia", "noah", "amelie", "freya"];
/** Simulates that a fictional friend likes (and maybe comments on) the visitor's new post. */
export function simulateReactions(postId: string, likedTitle: (n: string) => { sv: string; en: string }) {
  const who = userById[LIKERS[Math.floor(Math.random() * LIKERS.length)]];
  if (!who) return;
  setTimeout(() => {
    demo.notify({ kind: "social", title: likedTitle(who.name), href: `/community/p/${postId}`, actorId: who.id });
  }, 4000);
}
