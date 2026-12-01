"use client";

import { useMemo, useRef, useState } from "react";
import { ImagePlus, Pencil, Star, X } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { photos } from "@/features/destinations/photos";
import { tripActions, uid } from "@/features/trips/store";
import { tripEndDate } from "@/features/trips/route";
import type { JournalEntry, Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { Dialog } from "@/components/ui/dialog";
import { Photo } from "@/components/ui/photo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { wsCopy } from "../workspace-copy";
import type { WorkspaceCtx } from "../trip-workspace";
import { Section, fieldCls } from "./ui";

const MAX_DATA_URL = 250_000;

/** Downscales an image in the browser and returns a JPEG data URL of at most ~250 KB (or null). */
async function compressImage(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    for (const [side, q] of [[1400, 0.82], [1200, 0.75], [1000, 0.7], [800, 0.65], [640, 0.6], [480, 0.55]] as const) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * k);
      canvas.height = Math.round(img.naturalHeight * k);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      const out = canvas.toDataURL("image/jpeg", q);
      if (out.length <= MAX_DATA_URL) return out;
    }
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** A journal photo: a library photo id or a small uploaded data URL. */
export function JournalPhoto({ src, alt, className }: { src: string; alt: string; className?: string }) {
  if (photos[src]) return <Photo id={src} alt={alt} className={cn("[&>div]:rounded-sm", className)} sizes="(max-width: 640px) 50vw, 240px" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={cn("w-full rounded-sm object-cover", className)} />;
}

export function JournalTab({ trip, route }: WorkspaceCtx) {
  const { locale } = useI18n();
  const c = useCopy(wsCopy);
  const j = c.jn;
  const [editing, setEditing] = useState<JournalEntry | "new" | null>(null);
  const entries = useMemo(() => [...trip.journal].sort((a, b) => (a.date || a.createdAt).localeCompare(b.date || b.createdAt)), [trip.journal]);

  const remove = (e: JournalEntry) => {
    const before = trip.journal;
    tripActions.update(trip.id, { journal: trip.journal.filter((x) => x.id !== e.id) });
    toast(j.deleted, { actionLabel: c.ov.undo, action: () => tripActions.update(trip.id, { journal: before }) });
  };

  return (
    <div className="pb-16">
      <Section kicker={j.title} aside={<Button size="sm" variant="signal" className="rounded-sm" onClick={() => setEditing("new")}>+ {j.add}</Button>}>
        <p className="max-w-xl text-sm text-ink/80">{j.intro}</p>
      </Section>
      {entries.length === 0 ? (
        <div className="mt-8 border-y border-line py-12 text-center">
          <p className="mx-auto max-w-sm font-serif text-2xl text-night">{j.empty}</p>
          <Button variant="signal" className="mt-6 rounded-sm" onClick={() => setEditing("new")}>+ {j.add}</Button>
        </div>
      ) : (
        <ol className="relative mt-8 space-y-10 border-l border-line pl-6 sm:pl-8" data-testid="journal">
          {entries.map((e) => {
            const dest = destinationById[e.destinationId];
            return (
              <li key={e.id} className="group relative">
                <span className={cn("absolute -left-[29px] top-1.5 size-2.5 rounded-full sm:-left-[37px]", e.highlight ? "bg-rail" : "bg-line")} aria-hidden />
                <p className="meta flex flex-wrap gap-x-2 text-muted">
                  {e.date && <time dateTime={e.date} className="capitalize">{formatDate(e.date, locale, { weekday: "short", day: "numeric", month: "long" })}</time>}
                  {dest && <span>· {dName(dest, locale)}</span>}
                  {e.mood && <span>· {j.moods[e.mood]}</span>}
                  {e.highlight && <span className="text-signal">· ★ {j.highlight}</span>}
                </p>
                <h3 className="mt-1 font-serif text-2xl leading-snug text-night">{e.title || "—"}</h3>
                {e.text && <p className="mt-2 max-w-2xl whitespace-pre-line leading-relaxed text-ink/90">{e.text}</p>}
                {e.photos.length > 0 && (
                  <div className={cn("mt-4 grid gap-2", e.photos.length === 1 ? "max-w-xl grid-cols-1" : "grid-cols-2 sm:grid-cols-3")}>
                    {e.photos.map((p, i) => <JournalPhoto key={i} src={p} alt={e.title} className="aspect-[4/3]" />)}
                  </div>
                )}
                <div className="mt-3 flex gap-4 text-sm">
                  <button onClick={() => setEditing(e)} className="inline-flex items-center gap-1 text-muted hover:text-night"><Pencil className="size-3.5" aria-hidden /> {j.edit}</button>
                  <button onClick={() => remove(e)} className="text-muted hover:text-signal">{j.delete}</button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? j.add : j.edit} size="lg">
        {editing !== null && <EntryForm trip={trip} routeIds={route.slice(1).map((p) => p.destination.id)} entry={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Dialog>
    </div>
  );
}

function EntryForm({ trip, routeIds, entry, onDone }: { trip: Trip; routeIds: string[]; entry: JournalEntry | null; onDone: () => void }) {
  const { locale } = useI18n();
  const j = useCopy(wsCopy).jn;
  const today = new Date().toISOString().slice(0, 10);
  const end = tripEndDate(trip);
  const defaultDate = today >= trip.startDate && today <= end ? today : trip.startDate;
  const [v, setV] = useState<JournalEntry>(
    entry ?? { id: uid(), date: defaultDate, destinationId: routeIds[0] ?? "", title: "", text: "", photos: [], highlight: false, mood: "", createdAt: new Date().toISOString() },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const set = <K extends keyof JournalEntry>(k: K, val: JournalEntry[K]) => setV((x) => ({ ...x, [k]: val }));
  const places = [...new Set([trip.originId, ...routeIds])].filter((id) => destinationById[id]);
  const addPhoto = (p: string) => {
    if (v.photos.length >= 6) return setError(j.maxPhotos);
    if (!v.photos.includes(p)) set("photos", [...v.photos, p]);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const next = { ...v, title: v.title.trim(), text: v.text.trim() };
        if (!next.title && !next.text && !next.photos.length) return;
        tripActions.update(trip.id, { journal: entry ? trip.journal.map((x) => (x.id === entry.id ? next : x)) : [...trip.journal, next] });
        toast(j.savedToast);
        onDone();
      }}
      className="grid grid-cols-2 gap-3"
    >
      <label className="text-xs text-muted">{j.date}<input type="date" value={v.date} onChange={(e) => set("date", e.target.value)} className={fieldCls} /></label>
      <label className="text-xs text-muted">{j.place}
        <select value={v.destinationId} onChange={(e) => set("destinationId", e.target.value)} className={fieldCls}>
          <option value="">{j.noPlace}</option>
          {places.map((id) => <option key={id} value={id}>{dName(destinationById[id], locale)}</option>)}
        </select>
      </label>
      <label className="col-span-2 text-xs text-muted">{j.titleLabel}<input autoFocus maxLength={140} value={v.title} placeholder={j.titlePh} onChange={(e) => set("title", e.target.value)} className={fieldCls} /></label>
      <label className="col-span-2 text-xs text-muted">{j.text}<textarea rows={4} maxLength={4000} value={v.text} placeholder={j.textPh} onChange={(e) => set("text", e.target.value)} className={fieldCls} /></label>

      <div className="col-span-2">
        <p className="text-xs text-muted">{j.photos}</p>
        {v.photos.length > 0 && (
          <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {v.photos.map((p, i) => (
              <li key={i} className="relative">
                <JournalPhoto src={p} alt="" className="aspect-square" />
                <button type="button" onClick={() => set("photos", v.photos.filter((x) => x !== p))} className="absolute right-1 top-1 grid size-6 place-items-center rounded-sm bg-deep/80 text-night" aria-label={j.removePhoto}>
                  <X className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="meta mt-3 text-muted">{j.pickPhoto}</p>
        <div className="no-scrollbar mt-1.5 flex gap-2 overflow-x-auto pb-1">
          {places.filter((id) => photos[id]).map((id) => (
            <button type="button" key={id} onClick={() => addPhoto(id)} className={cn("w-16 shrink-0 text-left", v.photos.includes(id) && "opacity-40")} aria-label={dName(destinationById[id], locale)}>
              <Photo id={id} alt="" className="aspect-square [&>div]:rounded-sm" sizes="64px" />
              <span className="mt-0.5 block truncate text-[10px] text-muted">{dName(destinationById[id], locale)}</span>
            </button>
          ))}
        </div>
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setError("");
            if (!f.type.startsWith("image/")) return setError(j.notImage);
            setBusy(true);
            const data = await compressImage(f).catch(() => null);
            setBusy(false);
            if (!data) return setError(j.tooBig);
            addPhoto(data);
          }}
        />
        <button type="button" disabled={busy} onClick={() => file.current?.click()} className="mt-2 inline-flex items-center gap-1.5 rounded-sm border border-line px-3 py-1.5 text-sm text-night hover:border-night/50 disabled:opacity-50">
          <ImagePlus className="size-4" aria-hidden /> {busy ? j.uploading : j.upload}
        </button>
        <p className="mt-1 text-[11px] text-muted">{j.localNote}</p>
        {error && <p role="alert" className="mt-1 text-sm text-signal">{error}</p>}
      </div>

      <label className="text-xs text-muted">{j.mood}
        <select value={v.mood} onChange={(e) => set("mood", e.target.value as JournalEntry["mood"])} className={fieldCls}>
          {(["", "wow", "calm", "fun", "tired", "delicious"] as const).map((m) => <option key={m} value={m}>{j.moods[m]}</option>)}
        </select>
      </label>
      <label className="mt-5 flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={v.highlight} onChange={(e) => set("highlight", e.target.checked)} className="size-4 accent-[var(--color-rail)]" />
        <Star className="size-3.5 text-signal" aria-hidden /> {j.highlight}
      </label>
      <div className="col-span-2 mt-2 flex gap-2">
        <Button type="submit" variant="signal" className="rounded-sm" disabled={busy}>{j.save}</Button>
        <Button type="button" variant="ghost" className="rounded-sm" onClick={onDone}>{j.cancel}</Button>
      </div>
    </form>
  );
}
