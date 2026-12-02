"use client";

import { useMemo, useState } from "react";
import { Check, ImagePlus, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { demo, useDemo } from "@/features/demo/store";
import { gems } from "@/features/demo/content/gems";
import { ME } from "@/features/demo/content/users";
import type { Post, PostKind } from "@/features/demo/types";
import { destinationById } from "@/features/destinations/data";
import { photos } from "@/features/destinations/photos";
import { useTrips } from "@/features/trips/store";
import { toast } from "@/features/ui/toast";
import { Dialog } from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/avatar";
import { Photo } from "@/components/ui/photo";
import { DestinationSelect, fieldClass, labelClass } from "@/components/hub/parts";
import { cn } from "@/lib/utils";
import { communityCopy } from "./copy";
import { simulateReactions } from "./use-feed";

type Attach = "none" | "destination" | "gem" | "route";
const PHOTO_IDS = Object.keys(photos);

export function Composer({ onPosted }: { onPosted?: (p: Post) => void }) {
  const c = useCopy(communityCopy);
  const name = useDemo((s) => s.profile.name);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex w-full items-center gap-3 border-b border-line py-5 text-left">
        <Avatar userId={ME} size={40} name={name} />
        <span className="flex-1 rounded-full border border-line px-4 py-2.5 text-sm text-muted hover:border-night/50">{c.composerPrompt}</span>
        <ImagePlus className="size-5 text-muted" aria-hidden />
      </button>
      <ComposerDialog open={open} onClose={() => setOpen(false)} onPosted={onPosted} />
    </>
  );
}

function ComposerDialog({ open, onClose, onPosted }: { open: boolean; onClose: () => void; onPosted?: (p: Post) => void }) {
  const c = useCopy(communityCopy);
  const { locale } = useI18n();
  const trips = useTrips();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [library, setLibrary] = useState(false);
  const [q, setQ] = useState("");
  const [asClip, setAsClip] = useState(false);
  const [attach, setAttach] = useState<Attach>("none");
  const [destId, setDestId] = useState("");
  const [gemId, setGemId] = useState("");
  const [tripId, setTripId] = useState("");

  const lib = useMemo(() => {
    const term = q.trim().toLowerCase();
    return PHOTO_IDS.filter((id) => {
      if (!term) return true;
      const d = destinationById[id];
      return (d ? `${d.name.sv} ${d.name.en} ${d.country[locale]}` : id).toLowerCase().includes(term);
    }).slice(0, 30);
  }, [q, locale]);
  const sortedGems = useMemo(() => [...gems].sort((a, b) => a.name[locale].localeCompare(b.name[locale], locale)), [locale]);
  const routeTrip = trips?.find((t) => t.id === tripId);
  const valid = text.trim().length > 0 || picked.length > 0;

  const reset = () => {
    setText(""); setPicked([]); setLibrary(false); setQ(""); setAsClip(false); setAttach("none"); setDestId(""); setGemId(""); setTripId("");
  };
  const publish = () => {
    if (!valid) return;
    const gem = attach === "gem" ? gems.find((g) => g.id === gemId) : undefined;
    const route = attach === "route" && routeTrip && routeTrip.stops.length
      ? { name: { sv: routeTrip.name, en: routeTrip.name }, originId: routeTrip.originId, stops: routeTrip.stops.map((s) => ({ destinationId: s.destinationId, nights: s.nights })) }
      : undefined;
    const destinationId = attach === "destination" && destId ? destId : gem?.destinationId;
    const kind: PostKind = route ? "route" : gem ? "gem" : asClip && picked.length > 1 ? "clip" : picked.length ? "photo" : "update";
    const t = text.trim();
    const post = demo.addPost({
      kind,
      photos: picked.length ? picked : gem ? [gem.photo] : [],
      caption: { sv: t, en: t },
      destinationId,
      gemId: gem?.id,
      route,
      topics: route ? ["rail", "foryou"] : gem ? ["gems", "foryou"] : ["foryou"],
    });
    toast(c.published);
    simulateReactions(post.id, (n) => ({ sv: communityCopy.sv.likedYourPost(n), en: communityCopy.en.likedYourPost(n) }));
    onPosted?.(post);
    reset();
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} title={c.composerTitle} description={c.composerHelp} size="lg" closeLabel={c.cancel}>
      <div className="space-y-5">
        <label className={labelClass}>{c.text}
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={600} placeholder={c.textPh} className={cn(fieldClass, "resize-y placeholder:text-muted")} />
        </label>

        <div>
          <div className="flex items-center justify-between">
            <p className={labelClass}>{c.photos}{picked.length > 0 && <span className="ml-2 text-night">{c.photosPicked(picked.length)}</span>}</p>
            <button type="button" onClick={() => setLibrary((v) => !v)} aria-expanded={library} className="inline-flex items-center gap-1.5 text-sm text-signal hover:underline">
              <ImagePlus className="size-4" aria-hidden /> {library ? c.done : c.addPhotos}
            </button>
          </div>
          {picked.length > 0 && (
            <ul className="mt-2 flex gap-2 overflow-x-auto">
              {picked.map((id) => (
                <li key={id} className="relative size-20 shrink-0 overflow-hidden rounded-sm">
                  <Photo id={id} alt="" className="absolute inset-0" sizes="80px" />
                  <button type="button" onClick={() => setPicked((p) => p.filter((x) => x !== id))} className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-shade/70 text-white" aria-label={`× ${destinationById[id]?.name[locale] ?? id}`}>
                    <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {library && (
            <div className="mt-3 rounded-md border border-line p-3">
              <p className="meta text-muted">{c.photoLibrary}</p>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={c.photoSearch} aria-label={c.photoSearch} className={cn(fieldClass, "mt-2 placeholder:text-muted")} />
              <ul className="mt-3 grid max-h-64 grid-cols-3 gap-1.5 overflow-y-auto sm:grid-cols-5">
                {lib.map((id) => {
                  const on = picked.includes(id);
                  const label = destinationById[id]?.name[locale] ?? id.replace(/^hero-/, "");
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => setPicked((p) => (on ? p.filter((x) => x !== id) : p.length >= 4 ? p : [...p, id]))}
                        className={cn("group relative block aspect-square w-full overflow-hidden rounded-sm ring-2 ring-offset-1 ring-offset-paper", on ? "ring-rail" : "ring-transparent")}
                      >
                        <Photo id={id} alt="" className="absolute inset-0" sizes="120px" />
                        <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-shade/80 px-1.5 pb-1 pt-3 text-left text-[11px] text-white">{label}</span>
                        {on && <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-rail text-white"><Check className="size-3" aria-hidden /></span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {picked.length > 1 && (
            <label className="mt-3 flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={asClip} onChange={(e) => setAsClip(e.target.checked)} className="size-4 accent-[var(--color-rail)]" /> {c.asClip}
            </label>
          )}
        </div>

        <div>
          <p className={labelClass}>{c.attach}</p>
          <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label={c.attach}>
            {(["none", "destination", "gem", "route"] as Attach[]).map((a) => (
              <button key={a} type="button" role="radio" aria-checked={attach === a} onClick={() => setAttach(a)} className={cn("h-9 rounded-md border px-3 text-sm", attach === a ? "border-night bg-night text-deep" : "border-line text-night hover:border-night")}>
                {a === "none" ? c.none : a === "destination" ? c.destination : a === "gem" ? c.gem : c.kinds.route}
              </button>
            ))}
          </div>
          {attach === "destination" && <DestinationSelect value={destId} onChange={setDestId} placeholder="—" className="mt-3" />}
          {attach === "gem" && (
            <select value={gemId} onChange={(e) => setGemId(e.target.value)} className={cn(fieldClass, "mt-3")} aria-label={c.gem}>
              <option value="">—</option>
              {sortedGems.map((g) => <option key={g.id} value={g.id}>{g.name[locale]} · {destinationById[g.destinationId]?.name[locale]}</option>)}
            </select>
          )}
          {attach === "route" && (
            <select value={tripId} onChange={(e) => setTripId(e.target.value)} className={cn(fieldClass, "mt-3")} aria-label={c.route}>
              <option value="">{c.route}</option>
              {(trips ?? []).filter((t) => t.stops.length).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="h-11 rounded-full px-5 text-sm text-muted hover:text-night">{c.cancel}</button>
          <button type="button" disabled={!valid} onClick={publish} className="h-11 rounded-full bg-rail px-6 text-sm font-medium text-white hover:bg-rail-dark disabled:opacity-40">{c.publish}</button>
        </div>
      </div>
    </Dialog>
  );
}
