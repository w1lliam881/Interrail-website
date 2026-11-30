"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, BookmarkCheck, Check, Plus, Search, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { countryNames, destinationById, destinations, type Destination, type Tag } from "@/features/destinations/data";
import { haversineKm } from "@/features/route/distance";
import { toggleSaved, useSaved } from "@/features/saved/store";
import { dCountry, dLine, dName } from "@/features/destinations/util";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";

const tags: Tag[] = ["city", "coast", "mountains", "nature", "scenic", "culture", "food", "nightlife"];

/** Search + filter destinations. Used inline (Discover) and as a full-screen sheet (builder). */
export function DestinationBrowser({
  inRoute,
  onAdd,
  onRemove,
  addLabel,
  addedLabel,
  linkToDetail = false,
  extended = false,
  originId,
}: {
  inRoute: Set<string>;
  onAdd?: (id: string) => void;
  /** When given, selected items can be toggled off (selection mode). */
  onRemove?: (id: string) => void;
  addLabel?: string;
  addedLabel?: string;
  /** Titles/photos link to the destination page (Discover). */
  linkToDetail?: boolean;
  /** Country filter, sorting and save buttons (Discover). */
  extended?: boolean;
  originId?: string;
}) {
  const saved = useSaved();
  const [cc, setCc] = useState("");
  const [sort, setSort] = useState<"az" | "country" | "near">("az");
  const { t, locale } = useI18n();
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<Tag | null>(null);
  const list = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase(locale);
    const o = originId ? destinationById[originId] : null;
    const out = destinations.filter(
      (d) =>
        (!tag || d.tags.includes(tag)) &&
        (!cc || d.cc === cc) &&
        (!needle || [d.name.sv, d.name.en, d.country.sv, d.country.en].some((s) => s.toLocaleLowerCase(locale).includes(needle))),
    );
    const byName = (a: Destination, b: Destination) => a.name[locale].localeCompare(b.name[locale], locale);
    if (sort === "country") return out.sort((a, b) => a.country[locale].localeCompare(b.country[locale], locale) || byName(a, b));
    if (sort === "near" && o) return out.sort((a, b) => haversineKm(o, a) - haversineKm(o, b));
    return out.sort(byName);
  }, [q, tag, cc, sort, originId, locale]);
  const ccs = useMemo(() => [...new Set(destinations.map((d) => d.cc))].sort((a, b) => countryNames[a][locale].localeCompare(countryNames[b][locale], locale)), [locale]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <span className="sr-only">{t.app.picker.search}</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.app.picker.search}
            className="w-full rounded-full border border-line bg-surface py-2.5 pl-10 pr-4 text-night outline-none focus:border-night"
          />
        </label>
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {[null, ...tags].map((tg) => (
            <button
              key={tg ?? "all"}
              onClick={() => setTag(tg)}
              aria-pressed={tag === tg}
              className={cn("shrink-0 rounded-full px-3 py-1.5 text-sm", tag === tg ? "bg-night text-white" : "text-ink hover:bg-night/5")}
            >
              {tg ? t.tags[tg] : t.app.picker.all}
            </button>
          ))}
        </div>
      </div>
      {extended && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2 text-muted">{t.discover.country}
            <select value={cc} onChange={(e) => setCc(e.target.value)} className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-night">
              <option value="">{t.discover.allCountries}</option>
              {ccs.map((c) => <option key={c} value={c}>{countryNames[c][locale]}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 text-muted">{t.discover.sort}
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-night">
              <option value="az">{t.discover.sorts.az}</option>
              <option value="country">{t.discover.sorts.country}</option>
              {originId && <option value="near">{t.discover.sorts.near}</option>}
            </select>
          </label>
          <span className="text-muted" aria-live="polite">{t.discover.count(list.length)}</span>
        </div>
      )}
      {list.length === 0 && <p className="py-16 text-center text-muted">{t.app.picker.none}</p>}
      <ul className="mt-6 grid gap-x-5 gap-y-8 sm:grid-flow-dense sm:grid-cols-2 lg:grid-cols-3">
        {list.map((d, i) => {
          const added = inRoute.has(d.id);
          const feature = i % 7 === 0;
          return (
            <li key={d.id} className={cn("group relative", feature && "sm:col-span-2")}>
              <div className="relative">
                <Photo id={d.id} alt={dName(d, locale)} className={cn("[&>div]:rounded-sm", feature ? "[&>div]:aspect-[4/3] sm:[&>div]:aspect-[16/9]" : "[&>div]:aspect-[4/3]")} imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 640px) 100vw, 33vw" />
                {extended && (
                  <button
                    onClick={() => toggleSaved(d.id)}
                    aria-pressed={saved.includes(d.id)}
                    aria-label={`${saved.includes(d.id) ? t.guide.saved : t.guide.save} – ${dName(d, locale)}`}
                    style={{ zIndex: 2 }}
                    className="absolute left-3 top-3 grid size-9 place-items-center rounded-full bg-night/40 text-white backdrop-blur hover:bg-night/60"
                  >
                    {saved.includes(d.id) ? <BookmarkCheck className="size-4 text-sand" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
                  </button>
                )}
                {onAdd && (
                  <button
                    style={{ zIndex: 2 }}
                    onClick={() => (added ? onRemove?.(d.id) : onAdd(d.id))}
                    disabled={added && !onRemove}
                    aria-pressed={onRemove ? added : undefined}
                    className={cn(
                      "absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium shadow-soft transition-colors",
                      added ? (onRemove ? "bg-signal text-white" : "bg-paper/90 text-muted") : "bg-white text-night hover:bg-signal hover:text-white",
                    )}
                  >
                    {added ? <Check className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
                    {added ? addedLabel ?? t.app.picker.inRoute : addLabel ?? t.app.picker.add}
                    <span className="sr-only">{dName(d, locale)}</span>
                  </button>
                )}
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <h3 className={cn("font-serif text-night", feature ? "text-3xl" : "text-2xl")}>
                  {linkToDetail ? <Link href={`/app/discover/${d.id}`} className="hover:text-signal after:absolute after:inset-0">{dName(d, locale)}</Link> : dName(d, locale)}
                </h3>
                <p className="meta text-muted">{dCountry(d, locale)}</p>
              </div>
              {dLine(d, locale) && <p className="mt-1 text-sm leading-relaxed text-ink/75">{dLine(d, locale)}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function DestinationPickerSheet({
  open,
  onClose,
  inRoute,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  inRoute: Set<string>;
  onAdd: (id: string) => void;
}) {
  const { t } = useI18n();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t.app.picker.title}
          className="fixed inset-0 z-50 overflow-y-auto bg-bg"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 30 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="sticky top-0 z-10 border-b border-line bg-bg/95 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
              <h2 className="font-serif text-2xl text-night">{t.app.picker.title}</h2>
              <button onClick={onClose} className="grid size-10 place-items-center rounded-full hover:bg-night/5" aria-label={t.app.picker.close}>
                <X className="size-5" />
              </button>
            </div>
          </div>
          <div className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-8">
            <DestinationBrowser inRoute={inRoute} onAdd={onAdd} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
