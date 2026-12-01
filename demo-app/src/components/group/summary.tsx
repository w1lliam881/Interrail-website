"use client";

import Link from "next/link";
import { useMemo } from "react";
import { formatCurrency, formatDate } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { useI18n } from "@/i18n/provider";
import { joinedIds, ME_ID, openIdeasCount, unreadCount } from "@/features/trips/group";
import { groupMoney, SETTLE_EPSILON } from "@/features/trips/settle";
import { tripEndDate } from "@/features/trips/route";
import type { Trip } from "@/features/trips/schema";
import { AvatarStack } from "@/components/ui/avatar";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { groupCopy } from "./copy";
import { tabHref } from "./shared";

/** Compact group status for the trip overview: members, open ideas, unread messages, your balance. */
export function GroupSummary({ trip }: { trip: Trip }) {
  const c = useCopy(groupCopy);
  const { locale } = useI18n();
  const g = trip.group;
  const money = useMemo(() => (g ? groupMoney(g) : null), [g]);
  if (!g || !money) return null;
  const joined = joinedIds(trip);
  const invited = g.members.length - joined.length;
  const ideas = openIdeasCount(trip);
  const unread = unreadCount(trip);
  const bal = money.balances[ME_ID] ?? 0;
  const balText = Math.abs(bal) < SETTLE_EPSILON ? c.even : `${bal > 0 ? "+" : "−"}${formatCurrency(Math.abs(bal), trip.currency, locale)}`;

  const cells = [
    { href: tabHref(trip, "people"), label: c.tabs.people, value: <AvatarStack ids={g.members.map((m) => m.userId)} size={26} max={5} />, sub: c.peopleLead(joined.length, invited) },
    { href: tabHref(trip, "ideas"), label: c.tabs.ideas, value: <span className="font-serif text-2xl text-night">{ideas}</span>, sub: c.openIdeas(ideas) },
    { href: tabHref(trip, "chat"), label: c.tabs.chat, value: <span className={cn("font-serif text-2xl", unread ? "text-signal" : "text-night")}>{unread}</span>, sub: c.unread(unread) },
    { href: tabHref(trip, "expenses"), label: c.yourBalance, value: <span className={cn("font-serif text-2xl tabular-nums", bal < -SETTLE_EPSILON ? "text-signal" : "text-night")}>{balText}</span>, sub: bal > SETTLE_EPSILON ? c.owedToYou : bal < -SETTLE_EPSILON ? c.youOwe : c.settleNone },
  ];

  return (
    <section aria-label={c.group} className="grid grid-cols-2 border-y border-line md:grid-cols-4">
      {cells.map((x, i) => (
        <Link
          key={x.label}
          href={x.href}
          className={cn("group flex flex-col gap-1.5 px-4 py-4 transition-colors hover:bg-paper", i % 2 === 1 && "border-l border-line", i >= 2 && "border-t border-line md:border-t-0", i === 2 && "md:border-l")}
        >
          <span className="meta text-muted group-hover:text-night">{x.label}</span>
          <span className="flex min-h-8 items-center">{x.value}</span>
          <span className="truncate text-xs text-muted">{x.sub}</span>
        </Link>
      ))}
    </section>
  );
}

/** Card for My Trips → Group trips. */
export function GroupTripCard({ trip }: { trip: Trip }) {
  const c = useCopy(groupCopy);
  const { locale } = useI18n();
  const g = trip.group;
  if (!g) return null;
  const unread = unreadCount(trip);
  const ideas = openIdeasCount(trip);
  const end = tripEndDate(trip);
  const cover = trip.cover || trip.stops[0]?.destinationId || trip.originId;
  return (
    <Link href={`/trips/${trip.id}`} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-sm">
        <Photo id={cover} alt="" className="absolute inset-0" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 768px) 100vw, 33vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-shade/85 via-shade/10 to-transparent" aria-hidden />
        <span className="meta absolute left-3 top-3 bg-deep/80 px-2 py-1 text-night backdrop-blur-sm">{c.group}</span>
        {unread > 0 && (
          <span className="absolute right-3 top-3 inline-flex min-w-6 items-center justify-center rounded-full bg-rail px-1.5 py-0.5 font-mono text-xs text-white" aria-label={c.unread(unread)}>
            {unread}
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
          <div className="min-w-0">
            <h3 className="truncate font-serif text-2xl leading-tight text-night">{trip.name}</h3>
            <p className="meta mt-1 text-night/80">
              {formatDate(trip.startDate, locale, { day: "numeric", month: "short" })} – {formatDate(end, locale, { day: "numeric", month: "short", year: "numeric" })}
            </p>
          </div>
          <AvatarStack ids={g.members.map((m) => m.userId)} size={28} max={4} />
        </div>
      </div>
      <p className="mt-2.5 flex flex-wrap gap-x-3 text-xs text-muted">
        <span>{c.members(g.members.length)}</span>
        <span className={cn(ideas > 0 && "text-signal")}>{c.openIdeas(ideas)}</span>
        {unread > 0 && <span className="text-signal">{c.unread(unread)}</span>}
      </p>
    </Link>
  );
}
