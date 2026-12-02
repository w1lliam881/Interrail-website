"use client";

/**
 * Shared actions for any item (destination, gem, post, story): Save (+ collections), Like, Add to trip,
 * Send to group trip and Share. Every section uses these, so behaviour and data are identical everywhere.
 */
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, Check, Heart, Link2, Plus, Send, Share2, UsersRound } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { demo, useDemo } from "@/features/demo/store";
import { refKey, type ItemRef } from "@/features/demo/types";
import { resolveItem } from "@/features/demo/items";
import { addItemToTrip, itemDestination, tripFromRoute, tripHasItem } from "@/features/demo/add-to-trip";
import { friends } from "@/features/demo/content/users";
import { useTrips } from "@/features/trips/store";
import { groupActions } from "@/features/trips/group";
import { tripStatus } from "@/features/trips/export";
import { ME } from "@/features/demo/content/users";
import { toast } from "@/features/ui/toast";
import { Dialog } from "@/components/ui/dialog";
import { Photo } from "@/components/ui/photo";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { actionsCopy } from "./copy";

type Tone = "light" | "dark";
const iconBtn = (tone: Tone, on = false) =>
  cn(
    "inline-flex items-center justify-center gap-1.5 rounded-full text-sm transition-colors",
    tone === "light" ? "text-white hover:bg-white/15" : "text-night hover:bg-surface",
    on && (tone === "light" ? "text-white" : "text-signal"),
  );

// ── Save ────────────────────────────────────────────────────────────────
export function useIsSaved(r: ItemRef) {
  const key = refKey(r);
  return useDemo((s) => s.saved.some((x) => x.key === key));
}

export function SaveButton({ item, tone = "dark", label = false, className }: { item: ItemRef; tone?: Tone; label?: boolean; className?: string }) {
  const c = useCopy(actionsCopy);
  const saved = useIsSaved(item);
  const [pick, setPick] = useState(false);
  return (
    <>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const on = demo.toggleSave(item);
          toast(on ? c.savedToast : c.unsavedToast, on ? { actionLabel: c.toCollection, action: () => setPick(true) } : {});
        }}
        aria-pressed={saved}
        aria-label={saved ? c.saved : c.save}
        className={cn(iconBtn(tone, saved), label ? "h-10 px-3.5" : "size-10", className)}
      >
        {saved ? <BookmarkCheck className="size-5" aria-hidden fill="currentColor" /> : <Bookmark className="size-5" aria-hidden />}
        {label && <span>{saved ? c.saved : c.save}</span>}
      </button>
      <CollectionPicker item={item} open={pick} onClose={() => setPick(false)} />
    </>
  );
}

export function CollectionPicker({ item, open, onClose }: { item: ItemRef; open: boolean; onClose: () => void }) {
  const c = useCopy(actionsCopy);
  const collections = useDemo((s) => s.collections);
  const key = refKey(item);
  const [name, setName] = useState("");
  return (
    <Dialog open={open} onClose={onClose} title={c.collections} description={c.collectionsHelp} size="sm" closeLabel={c.close}>
      <ul className="space-y-1">
        {collections.map((col) => {
          const on = col.keys.includes(key);
          return (
            <li key={col.id}>
              <button onClick={() => demo.toggleInCollection(col.id, key)} aria-pressed={on} className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-night hover:bg-surface">
                <span>{col.name} <span className="text-xs text-muted">· {col.keys.length}</span></span>
                <span className={cn("grid size-6 place-items-center rounded-full border", on ? "border-night bg-night text-paper" : "border-line")}>{on && <Check className="size-3.5" aria-hidden />}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          demo.createCollection(name, key);
          setName("");
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={c.newCollectionPh} aria-label={c.newCollection} maxLength={60} className="min-w-0 flex-1 rounded-full border border-line bg-surface px-4 py-2 text-sm text-night outline-none focus:border-night" />
        <button className="rounded-full bg-night px-4 py-2 text-sm text-paper disabled:opacity-40" disabled={!name.trim()}>{c.create}</button>
      </form>
      <button onClick={onClose} className="mt-4 w-full rounded-full border border-line py-2.5 text-sm text-night hover:border-night">{c.done}</button>
    </Dialog>
  );
}

// ── Like ────────────────────────────────────────────────────────────────
export function LikeButton({ itemKey, base = 0, tone = "dark", showCount = true, className }: { itemKey: string; base?: number; tone?: Tone; showCount?: boolean; className?: string }) {
  const c = useCopy(actionsCopy);
  const { locale } = useI18n();
  const liked = useDemo((s) => s.likes.includes(itemKey));
  const n = base + (liked ? 1 : 0);
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        demo.toggleLike(itemKey);
      }}
      aria-pressed={liked}
      aria-label={liked ? c.liked : c.like}
      className={cn(iconBtn(tone, liked), "h-10 px-2.5", className)}
    >
      <Heart className={cn("size-5 transition-transform", liked && "scale-110 text-rail")} fill={liked ? "currentColor" : "none"} aria-hidden />
      {showCount && <span className="font-mono text-xs tabular-nums">{new Intl.NumberFormat(locale === "sv" ? "sv-SE" : "en-GB", { notation: n > 9999 ? "compact" : "standard" }).format(n)}</span>}
    </button>
  );
}

// ── Add to trip ─────────────────────────────────────────────────────────
export function AddToTripButton({ item, tone = "dark", label = true, className, variant = "plain" }: { item: ItemRef; tone?: Tone; label?: boolean; className?: string; variant?: "plain" | "solid" }) {
  const c = useCopy(actionsCopy);
  const [open, setOpen] = useState(false);
  if (!itemDestination(item)) return null;
  return (
    <>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        className={cn(
          variant === "solid" ? "inline-flex h-10 items-center gap-1.5 rounded-full bg-rail px-4 text-sm font-medium text-white hover:bg-rail-dark" : iconBtn(tone),
          variant === "plain" && (label ? "h-10 px-3" : "size-10"),
          className,
        )}
        aria-label={c.addToTrip}
      >
        <Plus className="size-5" aria-hidden />
        {label && <span>{c.addToTrip}</span>}
      </button>
      <AddToTripDialog item={item} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function AddToTripDialog({ item, open, onClose }: { item: ItemRef; open: boolean; onClose: () => void }) {
  const c = useCopy(actionsCopy);
  const { locale } = useI18n();
  const router = useRouter();
  const trips = useTrips();
  const view = resolveItem(item, locale);
  const candidates = useMemo(() => (trips ?? []).filter((t) => tripStatus(t) !== "completed"), [trips]);

  const choose = (tripId: string, name: string) => {
    const r = addItemToTrip(tripId, item, locale);
    onClose();
    if (!r.ok) return;
    const go = () => router.push(`/trips/${tripId}?tab=${item.kind === "gem" ? "activities" : "itinerary"}`);
    toast(r.already ? c.already(name) : r.addedPlan ? c.addedPlan(name) : c.addedStop(view?.title ?? "", name), { actionLabel: c.openTrip, action: go });
  };
  const createNew = () => {
    const dest = itemDestination(item);
    if (!dest || !view) return;
    const t = tripFromRoute({ name: view.title, stops: [{ destinationId: dest, nights: 2 }], locale });
    if (item.kind === "gem") addItemToTrip(t.id, item, locale);
    onClose();
    router.push(`/trips/${t.id}?tab=itinerary`);
  };

  return (
    <Dialog open={open} onClose={onClose} title={c.addToTrip} description={item.kind === "gem" ? c.addToTripGemHelp : c.addToTripHelp} closeLabel={c.close}>
      {view && (
        <div className="mb-4 flex items-center gap-3 rounded-xl bg-surface p-2.5">
          <Photo id={view.photo} alt="" className="size-12 shrink-0 overflow-hidden rounded-lg" sizes="48px" />
          <div className="min-w-0">
            <p className="truncate font-medium text-night">{view.title}</p>
            <p className="truncate text-xs text-muted">{view.subtitle}</p>
          </div>
        </div>
      )}
      {candidates.length === 0 && <p className="mb-3 text-sm text-muted">{c.noTrips}</p>}
      <ul className="space-y-1.5">
        {candidates.map((t) => {
          const has = tripHasItem(t, item);
          return (
            <li key={t.id}>
              <button onClick={() => choose(t.id, t.name)} disabled={has} className="flex w-full items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-left transition-colors hover:border-night disabled:opacity-50">
                <Photo id={t.cover || t.stops[0]?.destinationId || t.originId} alt="" className="size-10 shrink-0 overflow-hidden rounded-md" sizes="40px" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-night">{t.name}</span>
                  <span className="block text-xs text-muted">
                    {c.tripStatus[tripStatus(t)]} · {c.stops(t.stops.length)}{t.group ? ` · ${c.members(t.group.members.length)}` : ""}
                  </span>
                </span>
                {has ? <span className="text-xs text-muted">{c.inTrip}</span> : <Plus className="size-4 text-muted" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>
      <button onClick={createNew} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-night py-3 text-sm font-medium text-paper hover:bg-pine">
        <Plus className="size-4" aria-hidden /> {c.newTrip}
      </button>
    </Dialog>
  );
}

// ── Send to group trip ──────────────────────────────────────────────────
export function SendToGroupDialog({ item, open, onClose }: { item: ItemRef; open: boolean; onClose: () => void }) {
  const c = useCopy(actionsCopy);
  const { locale } = useI18n();
  const router = useRouter();
  const trips = useTrips();
  const groups = useMemo(() => (trips ?? []).filter((t) => t.group), [trips]);
  const [text, setText] = useState("");
  const view = resolveItem(item, locale);

  const send = (tripId: string, name: string) => {
    groupActions.postMessage(tripId, { authorId: ME, text, attachment: { kind: item.kind, id: item.id, title: view?.title ?? "", url: "" } });
    demo.recordShare(refKey(item), `group:${tripId}`);
    setText("");
    onClose();
    toast(c.sentToGroup(name), { actionLabel: c.openChat, action: () => router.push(`/trips/${tripId}?tab=chat`) });
  };

  return (
    <Dialog open={open} onClose={onClose} title={c.sendToGroup} description={c.sendToGroupHelp} closeLabel={c.close}>
      {groups.length === 0 ? (
        <p className="text-sm text-muted">{c.noGroups}</p>
      ) : (
        <>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={500} placeholder={c.messagePh} className="mb-3 w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-night outline-none focus:border-night" />
          <ul className="space-y-1.5">
            {groups.map((t) => (
              <li key={t.id}>
                <button onClick={() => send(t.id, t.name)} className="flex w-full items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-left hover:border-night">
                  <span className="flex -space-x-2">{t.group!.members.slice(0, 3).map((m) => <Avatar key={m.userId} userId={m.userId} size={28} />)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-night">{t.name}</span>
                    <span className="block text-xs text-muted">{c.members(t.group!.members.length)}</span>
                  </span>
                  <Send className="size-4 text-muted" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Dialog>
  );
}

export function SendToGroupButton({ item, tone = "dark", label = false, className }: { item: ItemRef; tone?: Tone; label?: boolean; className?: string }) {
  const c = useCopy(actionsCopy);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }} className={cn(iconBtn(tone), label ? "h-10 px-3" : "size-10", className)} aria-label={c.sendToGroup}>
        <UsersRound className="size-5" aria-hidden />
        {label && <span>{c.sendToGroup}</span>}
      </button>
      <SendToGroupDialog item={item} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

// ── Share ───────────────────────────────────────────────────────────────
export function ShareDialog({ item, open, onClose }: { item: ItemRef; open: boolean; onClose: () => void }) {
  const c = useCopy(actionsCopy);
  const { locale } = useI18n();
  const [group, setGroup] = useState(false);
  const view = resolveItem(item, locale);
  const key = refKey(item);
  return (
    <>
      <Dialog open={open && !group} onClose={onClose} title={c.shareTitle} description={view?.title} closeLabel={c.close}>
        <p className="meta mb-2 text-muted">{c.shareFriends}</p>
        <ul className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
          {friends.map((u) => (
            <li key={u.id}>
              <button
                onClick={() => {
                  demo.recordShare(key, u.id);
                  onClose();
                  toast(c.sentTo(u.name.split(" ")[0]));
                }}
                className="flex w-16 flex-col items-center gap-1.5 text-xs text-ink hover:text-night"
              >
                <Avatar userId={u.id} size={48} />
                <span className="w-full truncate text-center">{u.name.split(" ")[0]}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-1 text-xs text-muted">{c.shareFriendsNote}</p>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <button onClick={() => setGroup(true)} className="flex items-center justify-center gap-2 rounded-full border border-line py-2.5 text-sm text-night hover:border-night">
            <UsersRound className="size-4" aria-hidden /> {c.sendToGroup}
          </button>
          <button
            onClick={async () => {
              const url = `${location.origin}${view?.href ?? ""}`;
              try {
                await navigator.clipboard.writeText(url);
              } catch {}
              demo.recordShare(key, "link");
              onClose();
              toast(c.copied);
            }}
            className="flex items-center justify-center gap-2 rounded-full border border-line py-2.5 text-sm text-night hover:border-night"
          >
            <Link2 className="size-4" aria-hidden /> {c.copyLink}
          </button>
        </div>
      </Dialog>
      <SendToGroupDialog item={item} open={open && group} onClose={() => { setGroup(false); onClose(); }} />
    </>
  );
}

export function ShareButton({ item, tone = "dark", label = false, className }: { item: ItemRef; tone?: Tone; label?: boolean; className?: string }) {
  const c = useCopy(actionsCopy);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }} className={cn(iconBtn(tone), label ? "h-10 px-3" : "size-10", className)} aria-label={c.share}>
        <Share2 className="size-5" aria-hidden />
        {label && <span>{c.share}</span>}
      </button>
      <ShareDialog item={item} open={open} onClose={() => setOpen(false)} />
    </>
  );
}


