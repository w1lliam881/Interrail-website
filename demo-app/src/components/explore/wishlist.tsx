"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Bookmark, Check, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { demo, useDemo, useHydrated, type Collection } from "@/features/demo/store";
import { resolveItem, type ItemView } from "@/features/demo/items";
import { addItemToTrip, itemDestination, tripFromRoute } from "@/features/demo/add-to-trip";
import type { ItemKind } from "@/features/demo/types";
import { toast } from "@/features/ui/toast";
import { AddToTripButton, ShareButton } from "@/components/actions/item-actions";
import { Dialog } from "@/components/ui/dialog";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { relTime } from "./comments-sheet";
import { wishlistCopy } from "./copy";

type KindFilter = "all" | ItemKind;
const KINDS: KindFilter[] = ["all", "destination", "gem", "story", "post"];

export function Wishlist() {
  const c = useCopy(wishlistCopy);
  const sp = useSearchParams();
  const router = useRouter();
  const colId = sp.get("c");
  const tab = sp.get("tab") === "collections" || colId ? "collections" : "all";
  const go = (q: string) => router.replace(`/explore/wishlist${q}`, { scroll: false });

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-20 pt-8 sm:px-6 md:pt-12 lg:px-8">
      <header className="border-b border-line pb-6">
        <p className="meta text-signal">{c.kicker}</p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-night md:text-6xl">{c.title}</h1>
        <p className="mt-3 max-w-xl text-ink/85">{c.lead}</p>
        <nav className="-mb-6 mt-6 flex gap-6" aria-label={c.kicker}>
          {(["all", "collections"] as const).map((x) => (
            <button key={x} onClick={() => go(x === "all" ? "" : "?tab=collections")} aria-current={tab === x ? "page" : undefined} className={cn("border-b-2 pb-3 text-sm transition-colors", tab === x ? "border-rail text-night" : "border-transparent text-muted hover:text-night")}>
              {c.tabs[x]}
            </button>
          ))}
        </nav>
      </header>
      <div className="pt-8">{colId ? <CollectionView id={colId} onBack={() => go("?tab=collections")} /> : tab === "collections" ? <Collections onOpen={(id) => go(`?c=${id}`)} /> : <AllSaved />}</div>
    </div>
  );
}

function useViews(keys: string[]) {
  const { locale } = useI18n();
  return useMemo(() => keys.map((k) => resolveItem(k, locale)).filter(Boolean) as ItemView[], [keys, locale]);
}

function AllSaved() {
  const c = useCopy(wishlistCopy);
  const { locale } = useI18n();
  const hydrated = useHydrated();
  const saved = useDemo((s) => s.saved);
  const collections = useDemo((s) => s.collections);
  const [kind, setKind] = useState<KindFilter>("all");
  const keys = useMemo(() => saved.map((s) => s.key), [saved]);
  const views = useViews(keys);
  const list = views.filter((v) => kind === "all" || v.ref.kind === kind);
  const at = useMemo(() => new Map(saved.map((s) => [s.key, s.at])), [saved]);
  if (!hydrated) return <div className="h-64" aria-busy="true" />;
  if (!views.length) return <EmptySaved />;
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex flex-wrap gap-x-5 gap-y-2" role="group" aria-label={c.tabs.all}>
          {KINDS.map((k) => {
            const n = k === "all" ? views.length : views.filter((v) => v.ref.kind === k).length;
            if (k !== "all" && !n) return null;
            return (
              <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={cn("text-sm transition-colors", kind === k ? "text-night underline decoration-rail decoration-2 underline-offset-8" : "text-muted hover:text-night")}>
                {c.kinds[k]} <span className="font-mono text-xs">{n}</span>
              </button>
            );
          })}
        </div>
        <p className="meta text-muted">{c.count(views.length)}</p>
      </div>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
        {list.map((v, i) => {
          const inCols = collections.filter((col) => col.keys.includes(v.key));
          return (
            <li key={v.key} className={cn(i % 7 === 0 && "md:col-span-2 md:row-span-1")}>
              <SavedTile v={v} wide={i % 7 === 0} sub={`${c.kinds[v.ref.kind as KindFilter]} · ${c.savedAgo(relTime(at.get(v.key) ?? "", locale))}`} footer={inCols.length ? `${c.collectionsOf}: ${inCols.map((x) => x.name).join(", ")}` : undefined}
                action={<button onClick={() => { demo.toggleSave(v.ref); toast(c.unsaved, { actionLabel: c.undo, action: () => demo.toggleSave(v.ref) }); }} aria-label={`${c.unsave} – ${v.title}`} className="grid size-9 place-items-center rounded-sm bg-shade/60 text-night backdrop-blur hover:bg-shade/80"><Bookmark className="size-4 fill-current text-signal" aria-hidden /></button>} />
            </li>
          );
        })}
      </ul>
    </>
  );
}

function SavedTile({ v, sub, footer, action, wide }: { v: ItemView; sub: string; footer?: string; action: React.ReactNode; wide?: boolean }) {
  return (
    <div className="group">
      <div className="relative">
        <Link href={v.href} className="block overflow-hidden rounded-sm">
          <Photo id={v.photo} alt={v.title} className={wide ? "aspect-[16/10]" : "aspect-[4/5]"} imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes={wide ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 50vw, 25vw"} />
        </Link>
        <div className="absolute right-2 top-2 flex gap-1.5">{action}</div>
      </div>
      <p className="meta mt-3 text-muted">{sub}</p>
      <Link href={v.href} className={cn("mt-1 block font-serif leading-tight text-night hover:text-signal", wide ? "text-2xl" : "text-xl")}>{v.title}</Link>
      <p className="truncate text-sm text-muted">{v.subtitle}</p>
      {footer && <p className="mt-1 truncate text-xs text-sand">{footer}</p>}
      <div className="-ml-2 mt-1 flex items-center">
        <AddToTripButton item={v.ref} label={false} />
        <ShareButton item={v.ref} />
      </div>
    </div>
  );
}

function EmptySaved() {
  const c = useCopy(wishlistCopy);
  const { locale } = useI18n();
  const starters = ["destination:ljubljana", "destination:bergen", "destination:krakow", "destination:lisbon"].map((k) => resolveItem(k, locale)).filter(Boolean) as ItemView[];
  return (
    <div className="grid gap-10 border-y border-line py-12 md:grid-cols-[1fr_2fr]">
      <div>
        <Bookmark className="size-6 text-signal" aria-hidden />
        <h2 className="mt-4 font-serif text-3xl text-night">{c.emptyTitle}</h2>
        <p className="mt-2 text-ink/85">{c.emptyBody}</p>
        <Link href="/explore" className="mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-rail px-5 text-sm font-medium text-white hover:bg-rail-dark">{c.emptyCta} <ArrowRight className="size-4" aria-hidden /></Link>
      </div>
      <div>
        <p className="meta text-muted">{c.startWith}</p>
        <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {starters.map((v) => (
            <li key={v.key}>
              <Link href={v.href} className="group block">
                <Photo id={v.photo} alt="" className="aspect-[3/4] overflow-hidden rounded-sm" imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" sizes="200px" />
                <p className="mt-2 font-serif text-lg text-night group-hover:text-signal">{v.title}</p>
              </Link>
              <button onClick={() => demo.toggleSave(v.ref)} className="mt-1 inline-flex items-center gap-1 text-xs text-muted hover:text-night"><Plus className="size-3" aria-hidden /> {v.subtitle}</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Collections({ onOpen }: { onOpen: (id: string) => void }) {
  const c = useCopy(wishlistCopy);
  const { locale } = useI18n();
  const hydrated = useHydrated();
  const collections = useDemo((s) => s.collections);
  const [name, setName] = useState("");
  if (!hydrated) return <div className="h-64" aria-busy="true" />;
  return (
    <>
      <form
        className="flex max-w-md gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          demo.createCollection(name);
          setName("");
        }}
      >
        <label className="sr-only" htmlFor="new-col">{c.newCollection}</label>
        <input id="new-col" value={name} onChange={(e) => setName(e.target.value)} placeholder={`${c.newCollection} – ${c.namePh}`} maxLength={60} className="h-11 min-w-0 flex-1 rounded-md border border-line bg-paper px-4 text-sm text-night outline-none placeholder:text-muted focus:border-night/50" />
        <button disabled={!name.trim()} className="inline-flex h-11 items-center gap-1.5 rounded-md bg-rail px-4 text-sm font-medium text-white hover:bg-rail-dark disabled:opacity-40"><Plus className="size-4" aria-hidden /> {c.create}</button>
      </form>
      {collections.length === 0 ? (
        <p className="mt-10 border-y border-line py-12 text-center text-ink/85">{c.noCollections}</p>
      ) : (
        <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((col) => {
            const views = col.keys.map((k) => resolveItem(k, locale)).filter(Boolean) as ItemView[];
            const photos = views.map((v) => v.photo).filter(Boolean);
            return (
              <li key={col.id}>
                <button onClick={() => onOpen(col.id)} className="group block w-full text-left">
                  <div className="grid aspect-[4/3] grid-cols-3 grid-rows-2 gap-1 overflow-hidden rounded-sm bg-surface">
                    {photos.length ? (
                      <>
                        <Photo id={photos[0]} alt="" className="col-span-2 row-span-2" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="300px" />
                        <Photo id={photos[1] ?? photos[0]} alt="" className="" sizes="150px" />
                        <Photo id={photos[2] ?? photos[1] ?? photos[0]} alt="" className="" sizes="150px" />
                      </>
                    ) : (
                      <div className="col-span-3 row-span-2 grid place-items-center"><Bookmark className="size-6 text-muted" aria-hidden /></div>
                    )}
                  </div>
                  <p className="mt-3 font-serif text-2xl text-night group-hover:text-signal">{col.name}</p>
                  <p className="meta mt-1 text-muted">{c.items(views.length)}</p>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function CollectionView({ id, onBack }: { id: string; onBack: () => void }) {
  const c = useCopy(wishlistCopy);
  const { locale } = useI18n();
  const router = useRouter();
  const hydrated = useHydrated();
  const col = useDemo((s) => s.collections.find((x) => x.id === id));
  const saved = useDemo((s) => s.saved);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const views = useViews(col?.keys ?? []);
  const savedViews = useViews(useMemo(() => saved.map((s) => s.key), [saved]));
  if (!hydrated) return <div className="h-64" aria-busy="true" />;
  if (!col) {
    return (
      <div className="border-y border-line py-14 text-center">
        <p className="text-ink/85">{c.notFound}</p>
        <button onClick={onBack} className="mt-4 text-sm text-signal underline underline-offset-4">{c.back}</button>
      </div>
    );
  }
  const remove = (col: Collection) => {
    const copy = { ...col, keys: [...col.keys] };
    demo.deleteCollection(col.id);
    onBack();
    toast(c.deleted(col.name), { actionLabel: c.undo, action: () => demo.restoreCollection(copy) });
  };
  const places = views.filter((v) => itemDestination(v.ref));
  const plan = () => {
    const stops = [...new Set(places.map((v) => itemDestination(v.ref)!))].map((d) => ({ destinationId: d, nights: 2 }));
    const trip = tripFromRoute({ name: col.name, stops, locale });
    for (const v of places) if (v.ref.kind === "gem") addItemToTrip(trip.id, v.ref, locale);
    router.push(`/trips/${trip.id}`);
  };
  const addable = savedViews.filter((v) => !col.keys.includes(v.key));

  return (
    <>
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-night"><ArrowLeft className="size-4" aria-hidden /> {c.back}</button>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        {renaming ? (
          <form
            className="flex w-full max-w-lg gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              demo.renameCollection(col.id, name);
              setRenaming(false);
            }}
          >
            <label className="sr-only" htmlFor="rename">{c.rename}</label>
            <input id="rename" autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="h-12 min-w-0 flex-1 rounded-md border border-line bg-paper px-4 font-serif text-2xl text-night outline-none focus:border-night/50" />
            <button className="h-12 rounded-md bg-rail px-4 text-sm font-medium text-white">{c.save}</button>
            <button type="button" onClick={() => setRenaming(false)} className="h-12 px-3 text-sm text-muted hover:text-night">{c.cancel}</button>
          </form>
        ) : (
          <div>
            <h2 className="font-serif text-4xl leading-tight text-night md:text-5xl">{col.name}</h2>
            <p className="meta mt-2 text-muted">{c.items(views.length)}</p>
          </div>
        )}
        {!renaming && (
          <div className="flex flex-wrap items-center gap-1">
            <button onClick={() => setAdding(true)} className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm text-night hover:bg-surface"><Plus className="size-4" aria-hidden /> {c.addItems}</button>
            <button onClick={() => { setName(col.name); setRenaming(true); }} className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm text-night hover:bg-surface"><Pencil className="size-4" aria-hidden /> {c.rename}</button>
            <button onClick={() => remove(col)} className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm text-signal hover:bg-surface"><Trash2 className="size-4" aria-hidden /> {c.delete}</button>
          </div>
        )}
      </div>

      {views.length === 0 ? (
        <div className="border-b border-line py-14 text-center">
          <p className="font-serif text-2xl text-night">{c.emptyCollection}</p>
          <p className="mt-2 text-sm text-muted">{c.emptyCollectionBody}</p>
          <div className="mt-5 flex justify-center gap-2">
            {addable.length > 0 && <button onClick={() => setAdding(true)} className="inline-flex h-10 items-center gap-1.5 rounded-md bg-rail px-4 text-sm font-medium text-white hover:bg-rail-dark"><Plus className="size-4" aria-hidden /> {c.addItems}</button>}
            <Link href="/explore" className="inline-flex h-10 items-center rounded-md border border-line px-4 text-sm text-night hover:border-night/50">{c.emptyCta}</Link>
          </div>
        </div>
      ) : (
        <>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
            {views.map((v) => (
              <li key={v.key}>
                <SavedTile v={v} sub={c.kinds[v.ref.kind as KindFilter]}
                  action={<button onClick={() => { demo.toggleInCollection(col.id, v.key); toast(c.removedFrom, { actionLabel: c.undo, action: () => demo.toggleInCollection(col.id, v.key) }); }} aria-label={`${c.removeFrom} – ${v.title}`} className="grid size-9 place-items-center rounded-sm bg-shade/60 text-night backdrop-blur hover:bg-shade/80"><Minus className="size-4" aria-hidden /></button>} />
              </li>
            ))}
          </ul>
          {places.length > 0 && (
            <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-y border-line py-6">
              <p className="font-serif text-2xl text-night">{c.planFrom}</p>
              <button onClick={plan} className="inline-flex h-11 items-center gap-2 rounded-md bg-rail px-5 text-sm font-medium text-white hover:bg-rail-dark">{c.planFrom} <ArrowRight className="size-4" aria-hidden /></button>
            </div>
          )}
        </>
      )}

      <Dialog open={adding} onClose={() => setAdding(false)} title={c.addItems} description={c.addItemsHelp} closeLabel={c.close}>
        {addable.length === 0 ? (
          <p className="text-sm text-muted">{c.nothingToAdd}</p>
        ) : (
          <ul className="divide-y divide-line">
            {savedViews.map((v) => {
              const on = col.keys.includes(v.key);
              return (
                <li key={v.key}>
                  <button onClick={() => demo.toggleInCollection(col.id, v.key)} aria-pressed={on} className="flex w-full items-center gap-3 py-2.5 text-left">
                    <Photo id={v.photo} alt="" className="size-11 shrink-0 overflow-hidden rounded-sm" sizes="44px" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-night">{v.title}</span>
                      <span className="block truncate text-xs text-muted">{c.kinds[v.ref.kind as KindFilter]} · {v.subtitle}</span>
                    </span>
                    <span className={cn("grid size-6 place-items-center rounded-sm border", on ? "border-night bg-night text-deep" : "border-line")}>{on && <Check className="size-3.5" aria-hidden />}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <button onClick={() => setAdding(false)} className="mt-4 h-11 w-full rounded-md border border-line text-sm text-night hover:border-night/50">{c.done}</button>
      </Dialog>
    </>
  );
}
