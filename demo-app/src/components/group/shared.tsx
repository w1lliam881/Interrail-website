"use client";

/** Small building blocks shared by the group panels: context hook, badges, attachment cards, pickers. */
import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, ExternalLink, Lightbulb, Plus, Search } from "lucide-react";
import { formatDate, useI18n, type Locale } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById, destinations } from "@/features/destinations/data";
import { gemById, gems } from "@/features/demo/content/gems";
import { userById } from "@/features/demo/content/users";
import { resolveItem } from "@/features/demo/items";
import { addItemToTrip, tripHasItem } from "@/features/demo/add-to-trip";
import type { ItemRef } from "@/features/demo/types";
import { can, groupActions, myRole, ME_ID } from "@/features/trips/group";
import type { Attachment, GroupRole, Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { groupCopy, type GroupCopy } from "./copy";
import { notifyGroup, simulateVotes } from "./sim";

export function useGroup(trip: Trip) {
  const c = useCopy(groupCopy);
  const { locale } = useI18n();
  return { c, locale, role: myRole(trip), canEdit: can(trip, "edit"), canManage: can(trip, "manage") };
}

export const firstName = (id: string, c?: GroupCopy) => (id === ME_ID && c ? c.you : (userById[id]?.name ?? id).split(" ")[0]);
export const fullName = (id: string) => userById[id]?.name ?? id;
export const tabHref = (trip: Trip, tab: string) => `/trips/${trip.id}?tab=${tab}`;

export function RoleBadge({ role, c }: { role: GroupRole; c: GroupCopy }) {
  return (
    <span className={cn("meta inline-flex items-center rounded-full px-2 py-0.5", role === "owner" ? "bg-night text-deep" : role === "editor" ? "bg-mint text-forest" : "bg-surface text-ink")}>
      {c.roles[role]}
    </span>
  );
}

export function PanelHeader({ title, lead, action }: { title: string; lead?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-serif text-2xl text-night sm:text-3xl">{title}</h2>
        {lead && <p className="mt-1 max-w-prose text-sm text-muted">{lead}</p>}
      </div>
      {action}
    </div>
  );
}

export const inputCls = "w-full rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm text-night outline-none transition-colors placeholder:text-muted/80 focus:border-night";
export const labelCls = "meta mb-1.5 block text-muted";

// ── Attachments ─────────────────────────────────────────────────────────
export type AttachmentView = {
  kind: Attachment["kind"];
  title: string;
  subtitle: string;
  photo: string;
  href: string;
  external: boolean;
  /** Catalogue item behind it (for add to trip / suggest as idea). */
  item: ItemRef | null;
  destinationId: string | null;
};

export function attachmentView(a: Attachment, trip: Trip, locale: Locale, c: GroupCopy): AttachmentView {
  const base = { kind: a.kind, title: a.title, subtitle: c.kinds[a.kind], photo: "", href: "", external: false, item: null, destinationId: null } as AttachmentView;
  if (a.kind === "destination" || a.kind === "gem" || a.kind === "post" || a.kind === "story") {
    const v = resolveItem({ kind: a.kind, id: a.id }, locale);
    if (!v) return { ...base, title: a.title || a.id };
    return { ...base, title: v.title, subtitle: v.subtitle, photo: v.photo, href: v.href, item: v.ref, destinationId: v.destinationId };
  }
  if (a.kind === "activity") {
    const act = trip.activities.find((x) => x.id === a.id);
    const d = act ? destinationById[act.destinationId] : null;
    return {
      ...base, title: act?.title ?? a.title, photo: d?.id ?? "", href: tabHref(trip, "activities"), destinationId: d?.id ?? null,
      subtitle: [d?.name[locale], act?.date ? formatDate(act.date, locale, { weekday: "short", day: "numeric", month: "short" }) : ""].filter(Boolean).join(" · ") || c.kinds.activity,
    };
  }
  if (a.kind === "suggestion") {
    const s = trip.group?.suggestions.find((x) => x.id === a.id);
    const photo = s ? (s.kind === "gem" ? gemById[s.refId]?.photo ?? s.destinationId : s.refId || s.destinationId) : "";
    return { ...base, title: s?.title ?? a.title, subtitle: s ? `${c.kinds.suggestion} · ${c.ideaStatus[s.status]}` : c.kinds.suggestion, photo: photo ?? "", href: tabHref(trip, "ideas") };
  }
  if (a.kind === "booking") {
    const b = trip.bookings.find((x) => x.id === a.id);
    return { ...base, title: b?.title ?? a.title, subtitle: c.kinds.booking, photo: b?.destinationId ?? "", href: tabHref(trip, "documents") };
  }
  // link
  let host = "";
  try {
    host = new URL(a.url).hostname.replace(/^www\./, "");
  } catch {}
  return { ...base, title: a.title || host || a.url, subtitle: host || c.kinds.link, href: a.url, external: true };
}

/** "Suggest as idea" for any shared thing that maps to a place or a plan. */
export function suggestFromAttachment(trip: Trip, v: AttachmentView, locale: Locale, c: GroupCopy) {
  let sid: string | undefined;
  if (v.kind === "gem" && v.item) {
    const g = gemById[v.item.id];
    sid = groupActions.suggest(trip.id, { kind: "gem", title: v.title, refId: v.item.id, destinationId: g?.destinationId ?? "" })?.id;
  } else if (v.kind === "activity") {
    sid = groupActions.suggest(trip.id, { kind: "activity", title: v.title, destinationId: v.destinationId ?? "" })?.id;
  } else if (v.destinationId) {
    const d = destinationById[v.destinationId];
    sid = groupActions.suggest(trip.id, { kind: "destination", title: d ? d.name[locale] : v.title, refId: v.destinationId, destinationId: v.destinationId })?.id;
  }
  if (!sid) return;
  groupActions.systemLine(trip.id, c.sys.suggested(c.you, v.title));
  simulateVotes(trip.id, sid);
  toast(c.ideaPosted);
}

export function canSuggest(v: AttachmentView) {
  return v.kind === "gem" || v.kind === "activity" || (!!v.destinationId && v.kind !== "suggestion" && v.kind !== "booking");
}
export function addRefFor(v: AttachmentView): ItemRef | null {
  if (v.kind === "gem" && v.item) return v.item;
  if ((v.kind === "destination" || v.kind === "post" || v.kind === "story") && v.destinationId) return { kind: "destination", id: v.destinationId };
  return null;
}

export function addRefToTrip(trip: Trip, ref: ItemRef, title: string, locale: Locale, c: GroupCopy) {
  const r = addItemToTrip(trip.id, ref, locale);
  if (!r.ok) return;
  if (r.already) return toast(c.alreadyInTrip);
  groupActions.systemLine(trip.id, c.sys.added(title));
  notifyGroup("itinerary", trip.id, "chat", (x) => x.sys.added(title), () => trip.name);
  toast(c.addedToTrip(title));
}

export function AttachmentCard({ a, trip, own = false, compact = false }: { a: Attachment; trip: Trip; own?: boolean; compact?: boolean }) {
  const { c, locale, canEdit } = useGroup(trip);
  const v = attachmentView(a, trip, locale, c);
  const ref = addRefFor(v);
  const inTrip = ref ? tripHasItem(trip, ref) : false;
  const Title = (
    <>
      <span className="meta block text-muted">{c.kinds[v.kind]}</span>
      <span className="mt-0.5 block truncate font-medium text-night">{v.title}</span>
      {v.subtitle && v.subtitle !== c.kinds[v.kind] && <span className="block truncate text-xs text-muted">{v.subtitle}</span>}
    </>
  );
  const linkProps = v.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <div className={cn("overflow-hidden rounded-md border border-line bg-paper text-left text-ink shadow-soft", compact ? "w-full" : "w-[min(20rem,72vw)]", own && "ml-auto")}>
      <Link href={v.href || "#"} {...linkProps} className="group flex items-center gap-3 p-2.5 hover:bg-surface/60">
        {v.kind === "link" ? (
          <span className="grid size-14 shrink-0 place-items-center rounded-sm bg-mint text-forest"><ExternalLink className="size-5" aria-hidden /></span>
        ) : (
          <Photo id={v.photo} alt="" className="size-14 shrink-0 overflow-hidden rounded-sm" sizes="56px" />
        )}
        <span className="min-w-0 flex-1">{Title}</span>
      </Link>
      {!compact && (canSuggest(v) || ref) && (
        <div className="flex border-t border-line text-xs">
          {canSuggest(v) && (
            <button onClick={() => suggestFromAttachment(trip, v, locale, c)} className="flex flex-1 items-center justify-center gap-1.5 px-2 py-2 text-night hover:bg-surface">
              <Lightbulb className="size-3.5" aria-hidden /> {c.suggestAsIdea}
            </button>
          )}
          {ref && canEdit && (
            <button
              disabled={inTrip}
              onClick={() => addRefToTrip(trip, ref, v.title, locale, c)}
              className="flex flex-1 items-center justify-center gap-1.5 border-l border-line px-2 py-2 text-signal hover:bg-surface disabled:text-muted"
            >
              {inTrip ? <Check className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />} {inTrip ? c.alreadyInTrip : c.addToTrip}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Pickers ─────────────────────────────────────────────────────────────
const norm = (s: string, locale: Locale) => s.toLocaleLowerCase(locale).normalize("NFD").replace(/\p{M}/gu, "");

export function DestinationSearch({ onPick, selected = [], exclude = [], placeholder, limit = 8 }: { onPick: (id: string) => void; selected?: string[]; exclude?: string[]; placeholder: string; limit?: number }) {
  const { locale } = useI18n();
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const n = norm(q.trim(), locale);
    if (!n) return [];
    return destinations
      .filter((d) => !d.custom && !exclude.includes(d.id) && [d.name.sv, d.name.en, d.country.sv, d.country.en].some((s) => norm(s, locale).includes(n)))
      .sort((a, b) => Number(!norm(a.name[locale], locale).startsWith(n)) - Number(!norm(b.name[locale], locale).startsWith(n)) || (b.population ?? 0) - (a.population ?? 0))
      .slice(0, limit);
  }, [q, locale, exclude, limit]);
  return (
    <div>
      <label className="relative block">
        <span className="sr-only">{placeholder}</span>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className={cn(inputCls, "pl-10")} />
      </label>
      {list.length > 0 && (
        <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto">
          {list.map((d) => {
            const on = selected.includes(d.id);
            return (
              <li key={d.id}>
                <button type="button" onClick={() => onPick(d.id)} aria-pressed={on} className={cn("flex w-full items-center gap-3 rounded-md border px-2.5 py-2 text-left transition-colors", on ? "border-night bg-mint/50" : "border-transparent hover:border-line hover:bg-surface/60")}>
                  <Photo id={d.id} alt="" className="size-10 shrink-0 overflow-hidden rounded-sm" sizes="40px" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-night">{d.name[locale]}</span>
                    <span className="block truncate text-xs text-muted">{d.country[locale]}</span>
                  </span>
                  {on ? <Check className="size-4 text-forest" aria-hidden /> : <Plus className="size-4 text-muted" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function GemList({ ids, selected, onPick }: { ids: string[]; selected?: string; onPick: (id: string) => void }) {
  const { locale } = useI18n();
  if (!ids.length) return null;
  return (
    <ul className="grid gap-1.5 sm:grid-cols-2">
      {ids.map((id) => {
        const g = gemById[id];
        if (!g) return null;
        const d = destinationById[g.destinationId];
        const on = selected === id;
        return (
          <li key={id}>
            <button type="button" onClick={() => onPick(id)} aria-pressed={on} className={cn("flex w-full items-center gap-3 rounded-md border p-2 text-left transition-colors", on ? "border-night bg-mint/50" : "border-line hover:border-night/40")}>
              <Photo id={g.photo} alt="" className="size-11 shrink-0 overflow-hidden rounded-sm" sizes="44px" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-night">{g.name[locale]}</span>
                <span className="block truncate text-xs text-muted">{d ? d.name[locale] : g.cc}</span>
              </span>
              {on && <Check className="size-4 shrink-0 text-forest" aria-hidden />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function useGemSearch(q: string) {
  const { locale } = useI18n();
  return useMemo(() => {
    const n = norm(q.trim(), locale);
    return gems.filter((g) => !n || [g.name.sv, g.name.en, destinationById[g.destinationId]?.name[locale] ?? ""].some((s) => norm(s, locale).includes(n))).map((g) => g.id);
  }, [q, locale]);
}

/** Segmented control used for tab-like choices inside panels and dialogs. */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="no-scrollbar flex gap-1 overflow-x-auto rounded-full bg-surface p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors", value === o.id ? "bg-paper font-medium text-night shadow-soft" : "text-muted hover:text-night")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
