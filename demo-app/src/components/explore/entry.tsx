"use client";

/** Small shared pieces for Explore entries: display data, reason line, double-tap like media, simulated clips. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Heart } from "lucide-react";
import { useI18n, type Locale } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import { demo, useDemo } from "@/features/demo/store";
import { userById } from "@/features/demo/content/users";
import type { FeedEntry, Reason } from "@/features/explore/feed";
import { Photo } from "@/components/ui/photo";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { exploreCopy } from "./copy";

export type EntryView = { title: string; sub: string; photo: string; photos: string[]; href: string; caption: string; authorId: string | null; kindLabel: string };

export function entryView(e: FeedEntry, locale: Locale, c: (typeof exploreCopy)["sv"]): EntryView {
  switch (e.type) {
    case "destination":
      return { title: e.d.name[locale], sub: e.d.country[locale], photo: e.d.id, photos: [e.d.id], href: `/destinations/${e.d.id}`, caption: e.d.line?.[locale] ?? "", authorId: null, kindLabel: c.kinds.destination };
    case "gem": {
      const d = destinationById[e.gem.destinationId];
      return { title: e.gem.name[locale], sub: d ? `${d.name[locale]} · ${d.country[locale]}` : e.gem.cc, photo: e.gem.photo, photos: [e.gem.photo], href: `/gems/${e.gem.id}`, caption: e.gem.description[locale], authorId: null, kindLabel: `${c.kinds.gem} · ${c.gemCategory[e.gem.category]}` };
    }
    case "post": {
      const d = e.post.destinationId ? destinationById[e.post.destinationId] : null;
      return { title: d ? d.name[locale] : "", sub: d ? d.country[locale] : "", photo: e.post.photos[0] ?? "", photos: e.post.photos, href: `/community/p/${e.post.id}`, caption: e.post.caption[locale], authorId: e.post.authorId, kindLabel: e.post.kind === "clip" ? c.kinds.clip : c.kinds.post };
    }
    case "story":
      return { title: e.story.title[locale], sub: userById[e.story.authorId]?.name ?? "", photo: e.story.cover, photos: [e.story.cover], href: `/stories/${e.story.id}`, caption: e.story.dek[locale], authorId: e.story.authorId, kindLabel: c.kinds.story };
    case "journey":
      return { title: e.journey.title[locale], sub: e.journey.stops.map((s) => destinationById[s.id]?.name[locale]).filter(Boolean).join(" · "), photo: e.journey.cover, photos: [e.journey.cover], href: `/journeys/${e.journey.id}`, caption: e.journey.intro[locale], authorId: null, kindLabel: c.kinds.journey };
  }
}

export function reasonText(r: Reason | null, c: (typeof exploreCopy)["sv"], tags: Record<string, string>, locale: Locale) {
  if (!r) return "";
  switch (r.kind) {
    case "interest": return c.reason.interest(tags[r.tag] ?? r.tag);
    case "trip": return c.reason.trip(r.trip);
    case "saved": {
      const d = Object.values(destinationById).find((x) => x.name.en === r.place);
      return c.reason.saved(d?.name[locale] ?? r.place);
    }
    case "season": return c.reason.season(c.months[r.month - 1]);
    case "friend": return c.reason.friend(userById[r.userId]?.name.split(" ")[0] ?? "");
    case "new": return c.reason.new;
  }
}

/** Photo area with double-click / double-tap to like and a heart pop. */
export function LikeableMedia({ itemKey, children, className, label }: { itemKey: string | null; children: React.ReactNode; className?: string; label?: string }) {
  const [pop, setPop] = useState(0);
  const last = useRef(0);
  const liked = useDemo((s) => (itemKey ? s.likes.includes(itemKey) : false));
  const onTap = () => {
    if (!itemKey) return;
    const now = Date.now();
    if (now - last.current < 320) {
      if (!liked) demo.toggleLike(itemKey);
      setPop((p) => p + 1);
      last.current = 0;
    } else last.current = now;
  };
  return (
    <div className={cn("relative select-none", className)} onClick={onTap} title={label}>
      {children}
      {pop > 0 && (
        <span key={pop} className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
          <Heart className="otr-heart-pop size-24 text-white drop-shadow-[0_4px_18px_rgb(0_0_0/0.45)]" fill="currentColor" />
        </span>
      )}
    </div>
  );
}

/** A "clip": a locally simulated short video – slow pans across 2–4 photos with progress dots. */
export function ClipMedia({ photos, alt, className, sizes }: { photos: string[]; alt: string; className?: string; sizes?: string }) {
  const c = useCopy(exploreCopy);
  const list = photos.slice(0, 4);
  const [i, setI] = useState(0);
  const [visible, setVisible] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = el.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([en]) => setVisible(en.isIntersecting), { threshold: 0.5 });
    io.observe(node);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!visible || list.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 3200);
    return () => clearInterval(t);
  }, [visible, list.length]);
  return (
    <div ref={el} className={cn("relative overflow-hidden bg-shade", className)}>
      {list.map((p, k) => (
        <div key={p + k} className={cn("absolute inset-0 transition-opacity duration-1000", k === i ? "opacity-100" : "opacity-0", visible && "otr-clip")} aria-hidden={k !== i}>
          <Photo id={p} alt={k === i ? alt : ""} className="h-full w-full" sizes={sizes} />
        </div>
      ))}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex gap-1" aria-hidden>
        {list.map((p, k) => (
          <span key={p + k} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/35">
            {k < i && <span className="block h-full w-full bg-white" />}
            {k === i && <span key={`${i}-${visible}`} className="block h-full bg-white" style={visible ? { animation: "slide-progress 3.2s linear forwards" } : { width: 0 }} />}
          </span>
        ))}
      </div>
      <span className="meta pointer-events-none absolute left-3 top-6 inline-flex items-center gap-1.5 rounded-full bg-shade/55 px-2.5 py-1 text-white backdrop-blur" title={c.clipNote}>
        <span className="size-1.5 rounded-full bg-rail" aria-hidden /> {c.clipLabel}
      </span>
    </div>
  );
}

export function AuthorRow({ userId, sub, href, tone = "dark" }: { userId: string; sub?: string; href?: string; tone?: "dark" | "light" }) {
  const myName = useDemo((s) => s.profile.name);
  const name = userId === "me" ? myName : userById[userId]?.name ?? "?";
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Avatar userId={userId} size={34} name={name} />
      <div className="min-w-0 leading-tight">
        <Link href={userId === "me" ? "/community" : `/community/u/${userId}`} className={cn("block truncate text-sm font-medium hover:text-signal", tone === "dark" ? "text-night" : "text-white")}>{name}</Link>
        {sub && (href ? <Link href={href} className={cn("block truncate text-xs hover:underline", tone === "dark" ? "text-muted" : "text-white/75")}>{sub}</Link> : <span className={cn("block truncate text-xs", tone === "dark" ? "text-muted" : "text-white/75")}>{sub}</span>)}
      </div>
    </div>
  );
}
