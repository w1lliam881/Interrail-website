"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { resolveItem } from "@/features/demo/items";
import { userById } from "@/features/demo/content/users";
import { friendRecommendations } from "@/features/explore/feed";
import { SaveButton } from "@/components/actions/item-actions";
import { Photo } from "@/components/ui/photo";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { exploreCopy } from "./copy";

/** What fictional friends recommend – a horizontal rail (or a compact list in the desktop sidebar). */
export function FriendsRail({ variant = "rail" }: { variant?: "rail" | "list" }) {
  const c = useCopy(exploreCopy);
  const { locale } = useI18n();
  const recs = useMemo(() => friendRecommendations(), []);
  const items = recs.map((r) => ({ ...r, view: resolveItem(r.ref, locale) })).filter((x) => x.view);
  if (!items.length) return null;

  if (variant === "list") {
    return (
      <section aria-labelledby="friends-l" className="rounded-md border border-line bg-paper p-4">
        <h2 id="friends-l" className="font-serif text-xl text-night">{c.friendsTitle}</h2>
        <p className="text-xs text-muted">{c.friendsBody}</p>
        <ul className="mt-3 divide-y divide-line">
          {items.slice(0, 6).map(({ userId, ref, view }) => (
            <li key={`${userId}-${ref.kind}-${ref.id}`} className="flex items-center gap-3 py-2.5">
              <Link href={view!.href} className="group flex min-w-0 flex-1 items-center gap-3">
                <span className="relative shrink-0">
                  <Photo id={view!.photo} alt="" className="size-12 overflow-hidden rounded-lg" sizes="48px" />
                  <span className="absolute -bottom-1 -right-1"><Avatar userId={userId} size={22} /></span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-night group-hover:text-signal">{view!.title}</span>
                  <span className="block truncate text-xs text-muted">{c.friendsRecommends(userById[userId]?.name.split(" ")[0] ?? "")}</span>
                </span>
              </Link>
              <SaveButton item={ref} className="size-9" />
            </li>
          ))}
        </ul>
        <p className="meta mt-2 text-muted/80">{c.fictional}</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="friends-h">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="friends-h" className="font-serif text-2xl text-night sm:text-3xl">{c.friendsTitle}</h2>
          <p className="text-sm text-muted">{c.friendsBody}</p>
        </div>
        <p className="meta hidden text-muted/80 sm:block">{c.fictional}</p>
      </div>
      <ul className="no-scrollbar -mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:-mx-0 sm:px-0">
        {items.map(({ userId, ref, view }, i) => (
          <li key={`${userId}-${ref.kind}-${ref.id}`} className={cn("relative shrink-0 snap-start", i % 3 === 0 ? "w-56" : "w-44")}>
            <Link href={view!.href} className="group block">
              <Photo id={view!.photo} alt={view!.title} className={cn("overflow-hidden rounded-sm", i % 3 === 0 ? "aspect-[4/5]" : "aspect-[3/4]")} imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" sizes="224px" />
              <div className="absolute inset-x-0 top-0 flex items-center gap-2 p-2.5">
                <Avatar userId={userId} size={28} />
                <span className="truncate rounded-full bg-shade/50 px-2 py-0.5 text-xs text-white backdrop-blur">{userById[userId]?.name.split(" ")[0]}</span>
              </div>
              <p className="mt-2 font-serif text-lg leading-tight text-night group-hover:text-signal">{view!.title}</p>
              <p className="truncate text-xs text-muted">{ref.kind === "gem" ? `${c.kinds.gem} · ` : ""}{view!.subtitle}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
