"use client";

import Link from "next/link";
import { useState } from "react";
import { Bookmark, Check } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { neighbours } from "@/features/rail/network";
import { toggleSaved, useSaved } from "@/features/saved/store";
import { useTrips } from "@/features/trips/store";
import { latestTrip } from "@/features/trips/select";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";

export default function SavedPage() {
  const { t, locale } = useI18n();
  const sp = t.savedPage;
  const saved = useSaved().filter((id) => destinationById[id]);
  const trips = useTrips();
  const trip = trips?.length ? latestTrip(trips) : null;
  const [picked, setPicked] = useState<string[]>([]);
  const nf = (n: number) => n.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB");
  const stay = (id: string) => {
    const d = destinationById[id];
    const r = d.tags.includes("city") ? [2, 4] : d.tags.some((x) => ["mountains", "nature", "coast"].includes(x)) ? [2, 3] : [1, 2];
    return t.guide.stayRule(r[0], r[1]);
  };
  const rows: [string, (id: string) => React.ReactNode][] = [
    [sp.rows.country, (id) => destinationById[id].country[locale]],
    [sp.rows.region, (id) => t.guide.regions[destinationById[id].region]],
    [sp.rows.population, (id) => (destinationById[id].population ? nf(destinationById[id].population!) : t.guide.unknown)],
    [sp.rows.interests, (id) => destinationById[id].tags.map((x) => t.tags[x]).join(", ") || "—"],
    [sp.rows.stay, stay],
    [sp.rows.rail, (id) => neighbours(id).length],
    [sp.rows.inTrip, (id) => (trip?.stops.some((s) => s.destinationId === id) ? sp.yes : sp.no)],
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-8">
      <h1 className="font-serif text-5xl text-night">{sp.title}</h1>
      <p className="mt-3 max-w-xl text-ink/80">{saved.length ? sp.body : sp.empty}</p>
      {!saved.length && (
        <>
          <Link href="/app/discover" className="mt-6 inline-flex rounded-full bg-rail px-5 py-2.5 text-sm font-medium text-white hover:bg-forest-dark">{t.nav.discover}</Link>
          {/* A useful empty state: a few well-connected places to start a shortlist with. */}
          <section className="mt-14" aria-labelledby="start-h">
            <h2 id="start-h" className="font-mono text-[11px] uppercase tracking-[0.16em] text-sand">{sp.startWith}</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
              {["lisbon", "ljubljana", "krakow", "bergen"].map((id) => destinationById[id]).filter(Boolean).map((d) => (
                <li key={d.id} className="relative">
                  <Link href={`/app/discover/${d.id}`} className="group block">
                    <Photo id={d.id} alt="" className="[&>div]:aspect-[4/3] [&>div]:rounded-sm" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 640px) 50vw, 25vw" />
                    <p className="mt-2 font-serif text-xl text-night group-hover:text-signal">{d.name[locale]}</p>
                    <p className="text-xs text-muted">{d.country[locale]}</p>
                  </Link>
                  <button onClick={() => toggleSaved(d.id)} aria-label={`${t.guide.save} – ${d.name[locale]}`} className="absolute left-2 top-2 grid size-9 place-items-center rounded-full bg-deep/50 text-white backdrop-blur hover:bg-deep/70">
                    <Bookmark className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {picked.length >= 2 && (
        <section className="mt-10 overflow-x-auto rounded-lg border border-line bg-paper p-5" aria-labelledby="cmp">
          <div className="flex items-center justify-between">
            <h2 id="cmp" className="font-serif text-2xl text-night">{sp.compare}</h2>
            <button onClick={() => setPicked([])} className="text-sm text-muted hover:text-night">{sp.clear}</button>
          </div>
          <table className="mt-4 w-full min-w-[32rem] text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                <th scope="col" className="py-2 pr-4 font-normal text-muted"><span className="sr-only">—</span></th>
                {picked.map((id) => <th key={id} scope="col" className="py-2 pr-4 font-serif text-lg font-normal text-night">{destinationById[id].name[locale]}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, fn]) => (
                <tr key={label} className="border-b border-line/60">
                  <th scope="row" className="py-2.5 pr-4 text-left font-normal text-muted">{label}</th>
                  {picked.map((id) => <td key={id} className="py-2.5 pr-4 text-ink">{fn(id)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {saved.map((id) => {
          const d = destinationById[id];
          const on = picked.includes(id);
          return (
            <li key={id} className="group">
              <div className="relative">
                <Link href={`/app/discover/${id}`}><Photo id={id} alt={d.name[locale]} className="[&>div]:aspect-[4/3] [&>div]:rounded-md" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 640px) 100vw, 33vw" /></Link>
                <button onClick={() => toggleSaved(id)} aria-label={`${sp.remove} – ${d.name[locale]}`} className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-paper/60 text-sand backdrop-blur hover:bg-paper/80"><Bookmark className="size-4 fill-current" aria-hidden /></button>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <Link href={`/app/discover/${id}`} className="font-serif text-2xl text-night hover:text-signal">{d.name[locale]}</Link>
                <button
                  onClick={() => setPicked((p) => (on ? p.filter((x) => x !== id) : p.length < 3 ? [...p, id] : p))}
                  aria-pressed={on}
                  disabled={!on && picked.length >= 3}
                  className={cn("inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors disabled:opacity-40", on ? "border-rail bg-rail text-white" : "border-line text-ink hover:border-night")}
                >
                  {on && <Check className="size-3" aria-hidden />} {on ? sp.picked : sp.pick}
                </button>
              </div>
              <p className="text-sm text-muted">{d.country[locale]}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
