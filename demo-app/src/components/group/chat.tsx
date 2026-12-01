"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Paperclip, X } from "lucide-react";
import { formatDate, type Locale } from "@/i18n/provider";
import { useDemo } from "@/features/demo/store";
import { userById } from "@/features/demo/content/users";
import { resolveItem } from "@/features/demo/items";
import { parseRef } from "@/features/demo/types";
import { groupActions, ME_ID } from "@/features/trips/group";
import { buildRoute } from "@/features/trips/route";
import type { Attachment, Message, Trip } from "@/features/trips/schema";
import { Avatar, AvatarStack } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { AttachmentCard, attachmentView, GemList, inputCls, labelCls, Segmented, firstName, useGemSearch, useGroup } from "./shared";
import { setActiveChat, simulateReply, useTyping } from "./sim";
import type { GroupCopy } from "./copy";

const dayKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};
const time = (iso: string, locale: Locale) => new Intl.DateTimeFormat(locale === "sv" ? "sv-SE" : "en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

function dayLabel(iso: string, locale: Locale, c: GroupCopy) {
  const today = new Date();
  const y = new Date();
  y.setDate(today.getDate() - 1);
  if (dayKey(iso) === dayKey(today.toISOString())) return c.today;
  if (dayKey(iso) === dayKey(y.toISOString())) return c.yesterday;
  return formatDate(iso, locale, { weekday: "long", day: "numeric", month: "long" });
}

export function ChatPanel({ trip }: { trip: Trip }) {
  const { c, locale } = useGroup(trip);
  const g = trip.group!;
  const typingId = useTyping(trip.id);
  const scroller = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [text, setText] = useState("");
  const [att, setAtt] = useState<Attachment | null>(null);
  const [picker, setPicker] = useState(false);
  // Where the unread divider goes: the read marker as it was when the chat was opened.
  const [readMark] = useState(() => g.lastReadAt);
  const count = g.messages.length;

  // Mark read on open and whenever new messages arrive while the chat is on screen.
  // Bring the whole chat (with its composer) into view when it opens below the fold – above the mobile bottom nav.
  useEffect(() => {
    const el = panel.current;
    if (el && el.getBoundingClientRect().bottom > window.innerHeight) requestAnimationFrame(() => el.scrollIntoView({ block: "end" }));
  }, []);
  useEffect(() => {
    setActiveChat(trip.id, true);
    return () => setActiveChat(trip.id, false);
  }, [trip.id]);
  useEffect(() => {
    if (document.visibilityState === "visible") groupActions.markRead(trip.id);
    const onVis = () => document.visibilityState === "visible" && groupActions.markRead(trip.id);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [trip.id, count]);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: count > 0 ? "smooth" : "auto" });
  }, [count, typingId]);

  const send = () => {
    const body = text.trim();
    if (!body && !att) return;
    const m = groupActions.postMessage(trip.id, { authorId: ME_ID, text: body, attachment: att });
    setText("");
    setAtt(null);
    if (m) simulateReply(trip.id, m, locale);
  };

  const firstUnread = g.messages.find((m) => m.authorId !== ME_ID && m.createdAt > (readMark || ""))?.id;
  const others = g.members.filter((m) => m.status === "joined").map((m) => m.userId);

  return (
    <section
      ref={panel}
      className="flex min-h-[26rem] scroll-mb-20 flex-col overflow-hidden border-y border-line bg-deep md:scroll-mb-4 md:rounded-md md:border"
      style={{ height: "calc(100dvh - var(--group-chat-offset, 15rem))" }}
      aria-label={c.chatTitle}
    >
      <header className="flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <AvatarStack ids={others} size={30} max={5} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-serif text-lg leading-tight text-night">{trip.name}</h2>
          <p className="truncate text-xs text-muted">{others.map((u) => firstName(u, c)).join(", ")}</p>
        </div>
        <span className="meta shrink-0 border border-line px-1.5 py-0.5 text-muted" title={c.demoPeople}>{c.demo}</span>
      </header>

      <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6" role="log" aria-live="polite" aria-relevant="additions" aria-label={c.chatTitle}>
        {g.messages.length === 0 && <p className="mt-10 text-center text-sm text-muted">{c.chatEmpty}</p>}
        <ol className="mx-auto max-w-3xl">
          {g.messages.map((m, i) => {
            const prev = g.messages[i - 1];
            const newDay = !prev || dayKey(prev.createdAt) !== dayKey(m.createdAt);
            const grouped = !newDay && prev && !prev.system && !m.system && prev.authorId === m.authorId && new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < 5 * 60_000;
            return (
              <Fragment key={m.id}>
                {newDay && (
                  <li className="my-5 flex items-center gap-3" aria-hidden={false}>
                    <span className="h-px flex-1 bg-line" />
                    <span className="meta text-muted">{dayLabel(m.createdAt, locale, c)}</span>
                    <span className="h-px flex-1 bg-line" />
                  </li>
                )}
                {m.id === firstUnread && (
                  <li className="my-3 flex items-center gap-3">
                    <span className="h-px flex-1 bg-rail/60" />
                    <span className="meta text-signal">{c.newMessages}</span>
                    <span className="h-px flex-1 bg-rail/60" />
                  </li>
                )}
                <MessageRow m={m} trip={trip} grouped={!!grouped} c={c} locale={locale} />
              </Fragment>
            );
          })}
        </ol>
        <AnimatePresence>
          {typingId && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mx-auto mt-2 flex max-w-3xl items-center gap-2 text-xs text-muted">
              <Avatar userId={typingId} size={26} />
              <span className="inline-flex items-center gap-1 rounded-md border border-line bg-paper px-3 py-2" aria-hidden>
                {[0, 1, 2].map((k) => (
                  <motion.span key={k} className="size-1.5 rounded-full bg-muted" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: k * 0.18 }} />
                ))}
              </span>
              <span>{c.typing(firstName(typingId))}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Composer */}
      <form
        className="border-t border-line bg-paper px-3 py-2.5 sm:px-4"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        {att && (
          <div className="mb-2 flex items-center gap-2">
            <div className="min-w-0 flex-1"><AttachmentCard a={att} trip={trip} compact /></div>
            <button type="button" onClick={() => setAtt(null)} className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-surface hover:text-night" aria-label={c.removeAttachment}>
              <X className="size-4" aria-hidden />
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <button type="button" onClick={() => setPicker(true)} className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-surface hover:text-night" aria-label={c.attach} title={c.attach}>
            <Paperclip className="size-5" aria-hidden />
          </button>
          <label className="min-w-0 flex-1">
            <span className="sr-only">{c.composerPh}</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder={c.composerPh}
              aria-describedby="gc-hint"
              className="block max-h-32 min-h-11 w-full resize-none rounded-md border border-line bg-surface px-3.5 py-2.5 text-[15px] text-night outline-none placeholder:text-muted focus:border-night/60 [field-sizing:content]"
            />
          </label>
          <button type="submit" disabled={!text.trim() && !att} className="grid size-11 shrink-0 place-items-center rounded-full bg-rail text-white transition-opacity hover:bg-rail-dark disabled:opacity-35" aria-label={c.send}>
            <ArrowUp className="size-5" aria-hidden />
          </button>
        </div>
        <p id="gc-hint" className="mt-1 hidden pl-13 text-[11px] text-muted sm:block">{c.composerHint}</p>
      </form>

      <AttachPicker trip={trip} open={picker} onClose={() => setPicker(false)} onPick={(a) => { setAtt(a); setPicker(false); }} />
    </section>
  );
}

function MessageRow({ m, trip, grouped, c, locale }: { m: Message; trip: Trip; grouped: boolean; c: GroupCopy; locale: Locale }) {
  if (m.system) {
    return (
      <li className="my-3 text-center text-xs text-muted">
        <span>{m.text}</span> <span className="font-mono text-[10px] opacity-70">· {time(m.createdAt, locale)}</span>
      </li>
    );
  }
  const own = m.authorId === ME_ID;
  const u = userById[m.authorId];
  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn("flex gap-2.5", own ? "justify-end" : "justify-start", grouped ? "mt-1" : "mt-4")}
    >
      {!own && <div className="w-8 shrink-0">{!grouped && <Avatar userId={m.authorId} size={32} link />}</div>}
      <div className={cn("flex min-w-0 max-w-[82%] flex-col sm:max-w-[70%]", own ? "items-end" : "items-start")}>
        {!grouped && (
          <p className={cn("mb-1 flex items-baseline gap-2 text-xs", own && "flex-row-reverse")}>
            {!own && <Link href={`/community/u/${m.authorId}`} className="font-medium text-night hover:underline">{u?.name.split(" ")[0] ?? m.authorId}</Link>}
            <time dateTime={m.createdAt} className="font-mono text-[10px] text-muted">{time(m.createdAt, locale)}</time>
          </p>
        )}
        {m.text && (
          <p
            className={cn(
              "whitespace-pre-wrap break-words rounded-md px-3.5 py-2 text-[15px] leading-relaxed",
              own ? "bg-night text-deep" : "border border-line bg-paper text-ink",
            )}
          >
            {m.text}
          </p>
        )}
        {m.attachment && <div className={cn(m.text && "mt-1.5")}><AttachmentCard a={m.attachment} trip={trip} own={own} /></div>}
      </div>
    </motion.li>
  );
}

// ── Attachment picker ───────────────────────────────────────────────────
type PickTab = "trip" | "ideas" | "saved" | "gems" | "link";

function AttachPicker({ trip, open, onClose, onPick }: { trip: Trip; open: boolean; onClose: () => void; onPick: (a: Attachment) => void }) {
  const { c, locale } = useGroup(trip);
  const [tab, setTab] = useState<PickTab>("trip");
  const [gemQ, setGemQ] = useState("");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const saved = useDemo((s) => s.saved);
  const gemIds = useGemSearch(gemQ);
  const route = useMemo(() => buildRoute(trip), [trip]);
  const savedViews = useMemo(() => saved.map((x) => resolveItem(parseRef(x.key), locale)).filter((v) => !!v), [saved, locale]);
  const urlOk = /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(url.trim());

  const Row = ({ a }: { a: Attachment }) => {
    const v = attachmentView(a, trip, locale, c);
    return (
      <li>
        <button onClick={() => onPick({ ...a, title: v.title })} className="flex w-full items-center gap-3 border-b border-line px-1 py-2.5 text-left hover:bg-surface/60">
          <Photo id={v.photo} alt="" className="size-11 shrink-0 overflow-hidden rounded-sm" sizes="44px" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-night">{v.title}</span>
            <span className="block truncate text-xs text-muted">{v.subtitle}</span>
          </span>
        </button>
      </li>
    );
  };

  return (
    <Dialog open={open} onClose={onClose} title={c.attachTitle} size="lg" closeLabel={c.close}>
      <Segmented label={c.attachTitle} value={tab} onChange={setTab} options={(["trip", "ideas", "saved", "gems", "link"] as const).map((id) => ({ id, label: c.attachTabs[id] }))} />
      <div className="mt-4 max-h-[55dvh] overflow-y-auto">
        {tab === "trip" && (
          <>
            <p className={labelCls}>{c.stops}</p>
            <ul>{route.map((p, i) => <Row key={`${p.destination.id}-${i}`} a={{ kind: "destination", id: p.destination.id, title: "", url: "" }} />)}</ul>
            {trip.activities.length > 0 && (
              <>
                <p className={cn(labelCls, "mt-4")}>{c.activities}</p>
                <ul>{trip.activities.map((a) => <Row key={a.id} a={{ kind: "activity", id: a.id, title: a.title, url: "" }} />)}</ul>
              </>
            )}
          </>
        )}
        {tab === "ideas" && (
          trip.group!.suggestions.length ? <ul>{trip.group!.suggestions.map((s) => <Row key={s.id} a={{ kind: "suggestion", id: s.id, title: s.title, url: "" }} />)}</ul> : <p className="py-6 text-center text-sm text-muted">{c.nothingHere}</p>
        )}
        {tab === "saved" && (
          savedViews.length ? <ul>{savedViews.map((v) => <Row key={v!.key} a={{ kind: v!.ref.kind, id: v!.ref.id, title: v!.title, url: "" }} />)}</ul> : <p className="py-6 text-center text-sm text-muted">{c.nothingHere}</p>
        )}
        {tab === "gems" && (
          <>
            <input value={gemQ} onChange={(e) => setGemQ(e.target.value)} placeholder={c.searchGem} aria-label={c.searchGem} className={cn(inputCls, "mb-3")} />
            <GemList ids={gemIds} onPick={(id) => onPick({ kind: "gem", id, title: resolveItem({ kind: "gem", id }, locale)?.title ?? "", url: "" })} />
          </>
        )}
        {tab === "link" && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!urlOk) return;
              onPick({ kind: "link", id: url.trim().slice(0, 120), title: title.trim().slice(0, 200), url: url.trim().slice(0, 500) });
              setUrl("");
              setTitle("");
            }}
          >
            <label className="block">
              <span className={labelCls}>{c.linkUrl}</span>
              <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>{c.linkTitle}</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} className={inputCls} />
            </label>
            <button disabled={!urlOk} className="w-full rounded-full bg-night py-3 text-sm font-medium text-deep hover:bg-sand disabled:opacity-40">{c.shareLink}</button>
          </form>
        )}
      </div>
    </Dialog>
  );
}
