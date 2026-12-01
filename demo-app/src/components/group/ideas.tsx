"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CircleCheck, Lightbulb, MapPin, Plus, RotateCcw, ThumbsDown, ThumbsUp, Trash2, X } from "lucide-react";
import { formatDate } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { gemById } from "@/features/demo/content/gems";
import { userById } from "@/features/demo/content/users";
import { useDemo } from "@/features/demo/store";
import { buildRoute } from "@/features/trips/route";
import { groupActions, joinedIds, ME_ID } from "@/features/trips/group";
import type { Suggestion, Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { Avatar } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { DestinationSearch, GemList, inputCls, labelCls, PanelHeader, Segmented, firstName, useGemSearch, useGroup } from "./shared";
import { notifyGroup, simulateVotes } from "./sim";
import type { GroupCopy } from "./copy";

type Filter = "all" | "open" | "decided";
const statusOrder: Record<Suggestion["status"], number> = { open: 0, approved: 1, added: 2, rejected: 3 };

export function IdeasPanel({ trip }: { trip: Trip }) {
  const { c, canEdit } = useGroup(trip);
  const g = trip.group!;
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState(false);
  const list = useMemo(
    () =>
      g.suggestions
        .filter((s) => filter === "all" || (filter === "open" ? s.status === "open" : s.status !== "open"))
        .sort((a, b) => statusOrder[a.status] - statusOrder[b.status] || b.createdAt.localeCompare(a.createdAt)),
    [g.suggestions, filter],
  );

  return (
    <section>
      <PanelHeader
        title={c.ideasTitle}
        lead={c.ideasLead}
        action={
          <button onClick={() => setOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-full bg-rail px-4 text-sm font-medium text-white hover:bg-rail-dark">
            <Plus className="size-4" aria-hidden /> {c.suggest}
          </button>
        }
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label={c.ideasTitle}
          value={filter}
          onChange={setFilter}
          options={(["all", "open", "decided"] as const).map((id) => ({ id, label: `${c.filters[id]} · ${id === "all" ? g.suggestions.length : g.suggestions.filter((s) => (id === "open" ? s.status === "open" : s.status !== "open")).length}` }))}
        />
        {!canEdit && <p className="text-xs text-muted">{c.viewerHint}</p>}
      </div>
      {list.length === 0 ? (
        <p className="rounded-md border border-dashed border-line p-8 text-center text-sm text-muted">{c.noIdeas}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {list.map((s) => (
              <motion.li key={s.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                <IdeaCard trip={trip} s={s} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      <SuggestDialog trip={trip} open={open} onClose={() => setOpen(false)} />
    </section>
  );
}

function ideaPhoto(s: Suggestion) {
  if (s.kind === "gem") return gemById[s.refId]?.photo ?? s.destinationId;
  return s.refId || s.destinationId;
}

function IdeaCard({ trip, s }: { trip: Trip; s: Suggestion }) {
  const { c, locale, canEdit } = useGroup(trip);
  const router = useRouter();
  const voters = joinedIds(trip);
  const yes = Object.entries(s.votes).filter(([, v]) => v > 0).map(([u]) => u);
  const no = Object.entries(s.votes).filter(([, v]) => v < 0).map(([u]) => u);
  const waiting = voters.filter((u) => s.votes[u] === undefined);
  const total = Math.max(voters.length, yes.length + no.length, 1);
  const mine = s.votes[ME_ID];
  const dest = destinationById[s.destinationId];
  const href = s.kind === "gem" && gemById[s.refId] ? `/gems/${s.refId}` : s.kind === "destination" && destinationById[s.refId] ? `/destinations/${s.refId}` : null;
  const decided = s.status !== "open";

  const addToItinerary = () => {
    const ok = groupActions.addSuggestionToItinerary(trip.id, s.id, locale);
    if (!ok) return toast(c.ideaCantAdd);
    groupActions.systemLine(trip.id, c.sys.added(s.title));
    notifyGroup("itinerary", trip.id, "ideas", (x) => x.sys.added(s.title), () => trip.name);
    toast(c.ideaAdded(s.title), { actionLabel: c.open, action: () => router.push(`/trips/${trip.id}?tab=${s.kind === "destination" ? "itinerary" : "activities"}`) });
  };

  return (
    <article className={cn("flex h-full flex-col overflow-hidden rounded-md border bg-paper", s.status === "added" ? "border-forest-light/40" : s.status === "rejected" ? "border-line opacity-75" : "border-line")}>
      <div className="flex gap-3.5 p-4">
        <Photo id={ideaPhoto(s)} alt="" className="size-20 shrink-0 overflow-hidden rounded-md" sizes="80px" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="meta text-muted">{c.suggestKinds[s.kind]}</span>
            <StatusPill status={s.status} c={c} />
          </div>
          <h3 className="mt-1 font-serif text-lg leading-snug text-night">
            {href ? <Link href={href} className="hover:underline">{s.title}</Link> : s.title}
          </h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
            {dest && <span className="inline-flex items-center gap-1"><MapPin className="size-3" aria-hidden />{dest.name[locale]}</span>}
            <span>{dest ? "· " : ""}{c.suggestedBy(s.byId === ME_ID ? c.youObj : firstName(s.byId))} · {formatDate(s.createdAt, locale)}</span>
          </p>
        </div>
      </div>
      {s.note && <p className="-mt-1 px-4 pb-3 text-sm italic text-ink">“{s.note}”</p>}

      <div className="mt-auto border-t border-line px-4 py-3">
        {/* Result bar: yes · no · not voted */}
        <div className="flex h-2 overflow-hidden rounded-full bg-surface" role="img" aria-label={c.votesSummary(yes.length, no.length, waiting.length)}>
          <motion.span className="bg-forest-light" initial={false} animate={{ width: `${(yes.length / total) * 100}%` }} transition={{ duration: 0.4 }} />
          <motion.span className="bg-rail" initial={false} animate={{ width: `${(no.length / total) * 100}%` }} transition={{ duration: 0.4 }} />
        </div>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs text-muted">
            <VoterGroup ids={yes} icon={<ThumbsUp className="size-3.5 text-forest-light" aria-hidden />} />
            <VoterGroup ids={no} icon={<ThumbsDown className="size-3.5 text-signal" aria-hidden />} />
            <span className="hidden sm:inline">{c.votesSummary(yes.length, no.length, waiting.length)}</span>
          </div>
          {!decided && (
            <div className="flex items-center gap-1.5">
              <VoteButton on={mine === 1} onClick={() => groupActions.vote(trip.id, s.id, ME_ID, 1)} label={c.voteYes} tone="yes" />
              <VoteButton on={mine === -1} onClick={() => groupActions.vote(trip.id, s.id, ME_ID, -1)} label={c.voteNo} tone="no" />
            </div>
          )}
        </div>
        <p className="mt-1 text-xs text-muted sm:hidden">{c.votesSummary(yes.length, no.length, waiting.length)}</p>
      </div>

      {canEdit && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-line bg-surface/40 px-3 py-2.5">
          {s.status === "added" ? (
            <span className="inline-flex items-center gap-1.5 px-1 text-sm text-forest"><CircleCheck className="size-4" aria-hidden /> {c.inItinerary}</span>
          ) : (
            <>
              <button onClick={addToItinerary} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-night px-3.5 text-sm font-medium text-deep hover:bg-sand">
                <Plus className="size-4" aria-hidden /> {c.addToItinerary}
              </button>
              {s.status === "open" ? (
                <>
                  <button onClick={() => groupActions.setSuggestionStatus(trip.id, s.id, "approved")} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-paper px-3 text-sm text-night hover:border-night">
                    <Check className="size-4" aria-hidden /> {c.approve}
                  </button>
                  <button onClick={() => groupActions.setSuggestionStatus(trip.id, s.id, "rejected")} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-paper px-3 text-sm text-night hover:border-signal hover:text-signal">
                    <X className="size-4" aria-hidden /> {c.reject}
                  </button>
                </>
              ) : (
                <button onClick={() => groupActions.setSuggestionStatus(trip.id, s.id, "open")} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-paper px-3 text-sm text-night hover:border-night">
                  <RotateCcw className="size-3.5" aria-hidden /> {c.reopen}
                </button>
              )}
            </>
          )}
          {s.byId === ME_ID && s.status !== "added" && (
            <button onClick={() => groupActions.removeSuggestion(trip.id, s.id)} className="ml-auto grid size-9 place-items-center rounded-full text-muted hover:bg-paper hover:text-signal" aria-label={c.removeIdea} title={c.removeIdea}>
              <Trash2 className="size-4" aria-hidden />
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function StatusPill({ status, c }: { status: Suggestion["status"]; c: GroupCopy }) {
  const cls = { open: "bg-surface text-ink", approved: "bg-mint text-forest", added: "bg-forest-light text-deep", rejected: "bg-surface text-muted line-through" }[status];
  return <span className={cn("meta rounded-full px-2 py-0.5", cls)}>{c.ideaStatus[status]}</span>;
}

function VoterGroup({ ids, icon }: { ids: string[]; icon: React.ReactNode }) {
  if (!ids.length) return null;
  return (
    <span className="flex items-center gap-1.5">
      {icon}
      <span className="flex -space-x-1.5">
        {ids.map((u) => (
          <motion.span key={u} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            <Avatar userId={u} size={22} />
          </motion.span>
        ))}
      </span>
      <span className="sr-only">{ids.map((u) => userById[u]?.name ?? u).join(", ")}</span>
    </span>
  );
}

function VoteButton({ on, onClick, label, tone }: { on: boolean; onClick: () => void; label: string; tone: "yes" | "no" }) {
  const Icon = tone === "yes" ? ThumbsUp : ThumbsDown;
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-10 place-items-center rounded-full border transition-colors",
        on ? (tone === "yes" ? "border-forest-light bg-forest-light text-deep" : "border-rail bg-rail text-white") : "border-line bg-paper text-night hover:border-night",
      )}
    >
      <Icon className="size-4" aria-hidden />
    </button>
  );
}

// ── Suggest dialog ──────────────────────────────────────────────────────
export function SuggestDialog({ trip, open, onClose }: { trip: Trip; open: boolean; onClose: () => void }) {
  const { c, locale } = useGroup(trip);
  const [kind, setKind] = useState<Suggestion["kind"]>("destination");
  const [dest, setDest] = useState("");
  const [title, setTitle] = useState("");
  const [where, setWhere] = useState("");
  const [gem, setGem] = useState("");
  const [gemQ, setGemQ] = useState("");
  const [note, setNote] = useState("");
  const saved = useDemo((s) => s.saved);
  const savedGems = useMemo(() => saved.filter((x) => x.key.startsWith("gem:")).map((x) => x.key.slice(4)).filter((id) => gemById[id]), [saved]);
  const allGems = useGemSearch(gemQ);
  const routeDests = useMemo(() => buildRoute(trip).map((p) => p.destination), [trip]);
  const inRoute = useMemo(() => routeDests.map((d) => d.id), [routeDests]);

  const reset = () => {
    setDest(""); setTitle(""); setWhere(""); setGem(""); setGemQ(""); setNote("");
  };
  const ready = kind === "destination" ? !!dest : kind === "activity" ? title.trim().length > 1 : !!gem;
  const submit = () => {
    if (!ready) return;
    let sg: Suggestion | null = null;
    if (kind === "destination") sg = groupActions.suggest(trip.id, { kind, title: destinationById[dest].name[locale], refId: dest, destinationId: dest, note });
    else if (kind === "activity") sg = groupActions.suggest(trip.id, { kind, title: title.trim(), destinationId: where || routeDests[1]?.id || "", note });
    else sg = groupActions.suggest(trip.id, { kind, title: gemById[gem].name[locale], refId: gem, destinationId: gemById[gem].destinationId, note });
    if (!sg) return;
    groupActions.systemLine(trip.id, c.sys.suggested(c.you, sg.title));
    simulateVotes(trip.id, sg.id);
    toast(c.ideaPosted);
    reset();
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} title={c.suggestTitle} size="lg" closeLabel={c.close}>
      <Segmented label={c.suggestTitle} value={kind} onChange={setKind} options={(["destination", "activity", "gem"] as const).map((id) => ({ id, label: c.suggestKinds[id] }))} />
      <div className="mt-5 space-y-4">
        {kind === "destination" && (
          <>
            {dest && (
              <div className="flex items-center gap-3 rounded-md bg-mint/50 p-2.5">
                <Photo id={dest} alt="" className="size-12 shrink-0 overflow-hidden rounded-sm" sizes="48px" />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-night">{destinationById[dest]?.name[locale]}</span>
                  <span className="block text-xs text-muted">{destinationById[dest]?.country[locale]}</span>
                </span>
                <button onClick={() => setDest("")} className="grid size-8 place-items-center rounded-full text-muted hover:bg-paper" aria-label={c.cancel}><X className="size-4" aria-hidden /></button>
              </div>
            )}
            <DestinationSearch placeholder={c.searchDest} onPick={setDest} selected={dest ? [dest] : []} exclude={inRoute} />
          </>
        )}
        {kind === "activity" && (
          <>
            <label className="block">
              <span className={labelCls}>{c.activityTitle}</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder={c.activityTitlePh} className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>{c.activityWhere}</span>
              <select value={where || routeDests[1]?.id || ""} onChange={(e) => setWhere(e.target.value)} className={inputCls}>
                {routeDests.map((d, i) => (
                  <option key={`${d.id}-${i}`} value={d.id}>{d.name[locale]}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {kind === "gem" && (
          <>
            {savedGems.length > 0 && (
              <div>
                <p className={labelCls}>{c.savedGems}</p>
                <GemList ids={savedGems} selected={gem} onPick={setGem} />
              </div>
            )}
            <div>
              <p className={labelCls}>{c.allGems}</p>
              <input value={gemQ} onChange={(e) => setGemQ(e.target.value)} placeholder={c.searchGem} aria-label={c.searchGem} className={cn(inputCls, "mb-2")} />
              <div className="max-h-60 overflow-y-auto">
                <GemList ids={allGems.filter((id) => !savedGems.includes(id))} selected={gem} onPick={setGem} />
              </div>
            </div>
          </>
        )}
        <label className="block">
          <span className={labelCls}>{c.note}</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} placeholder={c.notePh} className={inputCls} />
        </label>
      </div>
      <button onClick={submit} disabled={!ready} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-night py-3 text-sm font-medium text-deep hover:bg-sand disabled:opacity-40">
        <Lightbulb className="size-4" aria-hidden /> {c.suggestSend}
      </button>
    </Dialog>
  );
}
