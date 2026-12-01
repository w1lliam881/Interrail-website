"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { dName } from "@/features/destinations/util";
import { tripActions } from "@/features/trips/store";
import { gems } from "@/features/demo/content/gems";
import { addItemToTrip } from "@/features/demo/add-to-trip";
import type { Activity, Trip } from "@/features/trips/schema";
import type { RoutePoint } from "@/features/trips/route";
import { toast } from "@/features/ui/toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { wsCopy } from "../workspace-copy";
import type { WorkspaceCtx } from "../trip-workspace";
import { Section, fieldCls } from "./ui";

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** The dates you are in a place: arrival … last full day (at least the arrival day). */
const datesOf = (p: RoutePoint) => Array.from({ length: Math.max(1, p.nights) }, (_, k) => addDays(p.arrival, k));

/** Activities per destination and day: own plans, Hidden Gems, group-approved ideas and demo bookings. */
export function ActivitiesTab({ trip, route, rowRef, selected, onSelect }: WorkspaceCtx) {
  const { locale } = useI18n();
  const c = useCopy(wsCopy).ac;
  const undo = useCopy(wsCopy).ov.undo;
  const places = route.map((p, i) => ({ p, i })).slice(1);
  const [adding, setAdding] = useState(false);

  if (!places.length) return <p className="pb-16 text-ink/80">{c.empty}</p>;
  return (
    <div className="pb-16">
      <Section kicker={c.title} aside={<Link href={`/hub?trip=${trip.id}&tab=activities`} className="rounded-sm bg-rail px-3.5 py-1.5 text-sm font-medium text-white hover:bg-rail-dark">{c.book} →</Link>}>
        <p className="max-w-xl text-sm text-ink/80">{c.intro}</p>
        {adding ? (
          <AddForm trip={trip} route={route} onDone={() => setAdding(false)} />
        ) : (
          <Button size="sm" variant="secondary" className="mt-4 rounded-sm" onClick={() => setAdding(true)}>+ {c.add}</Button>
        )}
      </Section>
      <ol className="mt-8 space-y-10">
        {places.map(({ p, i }) => {
          const dates = datesOf(p);
          const acts = trip.activities.filter((a) => a.destinationId === p.destination.id);
          const undated = acts.filter((a) => !a.date || !dates.includes(a.date));
          const ideas = gems.filter((g) => g.destinationId === p.destination.id && !trip.activities.some((a) => a.refId === g.id)).slice(0, 3);
          return (
            <li key={p.stopId} ref={(el) => rowRef(i, el)} className={cn("border-t border-line pt-5", selected === i && "bg-paper/40")}>
              <button onClick={() => onSelect(i)} className="flex w-full items-baseline justify-between gap-3 text-left">
                <span className="font-serif text-2xl text-night">{dName(p.destination, locale)}</span>
                <span className="meta text-muted">{acts.length}</span>
              </button>
              <ul className="mt-3">
                {dates.map((d) => {
                  const list = acts.filter((a) => a.date === d).sort((a, b) => a.time.localeCompare(b.time));
                  return (
                    <li key={d} className="grid grid-cols-[6rem_1fr] gap-4 border-t border-line/60 py-2.5 sm:grid-cols-[7.5rem_1fr]">
                      <time dateTime={d} className="meta pt-1 capitalize text-muted">{formatDate(d, locale, { weekday: "short", day: "numeric", month: "short" })}</time>
                      <div className="space-y-2">
                        {list.length === 0 && <p className="text-sm text-muted/80">—</p>}
                        {list.map((a) => <Row key={a.id} trip={trip} a={a} dates={dates} />)}
                      </div>
                    </li>
                  );
                })}
                {undated.length > 0 && (
                  <li className="grid grid-cols-[6rem_1fr] gap-4 border-t border-line/60 py-2.5 sm:grid-cols-[7.5rem_1fr]">
                    <span className="meta pt-1 text-signal">{c.noDate}</span>
                    <div className="space-y-2">{undated.map((a) => <Row key={a.id} trip={trip} a={a} dates={dates} />)}</div>
                  </li>
                )}
              </ul>
              {ideas.length > 0 && (
                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="meta text-muted">{c.ideas}</span>
                  {ideas.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => {
                        const before = trip.activities;
                        addItemToTrip(trip.id, { kind: "gem", id: g.id }, locale);
                        toast(c.added(g.name[locale]), { actionLabel: undo, action: () => tripActions.setActivities(trip.id, before) });
                      }}
                      className="text-night underline decoration-line underline-offset-4 hover:decoration-signal"
                    >
                      + {g.name[locale]}
                    </button>
                  ))}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Row({ trip, a, dates }: { trip: Trip; a: Activity; dates: string[] }) {
  const { locale } = useI18n();
  const c = useCopy(wsCopy).ac;
  const undo = useCopy(wsCopy).ov.undo;
  const booking = trip.bookings.find((b) => b.kind === "activity" && b.destinationId === a.destinationId && b.title.toLowerCase() === a.title.toLowerCase());
  return (
    <div className="group flex items-start gap-3 text-sm" data-activity={a.source}>
      <div className="min-w-0 flex-1">
        <p className="text-night">
          {a.time && <span className="mr-2 font-mono text-muted">{a.time}</span>}
          {a.source === "gem" && a.refId ? <Link href={`/gems/${a.refId}`} className="hover:text-signal">{a.title}</Link>
            : a.url ? <a href={a.url} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-4 hover:decoration-signal">{a.title}</a> : a.title}
        </p>
        <p className="meta mt-0.5 text-muted">
          <span className={a.source === "gem" ? "text-signal" : a.source === "group" ? "text-alpine" : ""}>{c.sources[a.source]}</span>
          {booking?.demo && <span className="ml-2 text-signal">· Demo</span>}
          {a.notes && <span className="normal-case tracking-normal"> · {a.notes}</span>}
        </p>
      </div>
      <select
        value={dates.includes(a.date) ? a.date : ""}
        onChange={(e) => tripActions.saveActivity(trip.id, { ...a, date: e.target.value })}
        aria-label={`${c.move} – ${a.title}`}
        className="max-w-[7.5rem] rounded-sm border border-line bg-surface px-1.5 py-1 text-xs text-ink"
      >
        <option value="">{c.noDate}</option>
        {dates.map((d) => <option key={d} value={d}>{formatDate(d, locale, { weekday: "short", day: "numeric", month: "short" })}</option>)}
      </select>
      <button
        onClick={() => {
          const before = trip.activities;
          tripActions.setActivities(trip.id, trip.activities.filter((x) => x.id !== a.id));
          toast(c.removed, { actionLabel: undo, action: () => tripActions.setActivities(trip.id, before) });
        }}
        className="pt-1 text-muted hover:text-signal [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus:opacity-100"
        aria-label={`${c.removed} – ${a.title}`}
      >
        <X className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}

function AddForm({ trip, route, onDone }: { trip: Trip; route: RoutePoint[]; onDone: () => void }) {
  const { locale } = useI18n();
  const c = useCopy(wsCopy).ac;
  const places = useMemo(() => route.slice(1), [route]);
  const [dest, setDest] = useState(places[0]?.destination.id ?? "");
  const point = places.find((p) => p.destination.id === dest) ?? places[0];
  const dates = point ? datesOf(point) : [];
  const [date, setDate] = useState(dates[0] ?? "");
  const [time, setTime] = useState("");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  return (
    <form
      className="mt-4 grid grid-cols-2 gap-3 border-y border-line py-4 sm:grid-cols-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim() || !dest) return;
        tripActions.saveActivity(trip.id, { destinationId: dest, date, time, title: title.trim(), notes: notes.trim(), url: "", source: "user", refId: "" });
        toast(c.added(title.trim()));
        onDone();
      }}
    >
      <label className="col-span-2 text-xs text-muted sm:col-span-4">{c.what}
        <input autoFocus required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={c.wherePh} className={fieldCls} />
      </label>
      <label className="text-xs text-muted">{c.where}
        <select value={dest} onChange={(e) => { setDest(e.target.value); const p = places.find((x) => x.destination.id === e.target.value); setDate(p ? datesOf(p)[0] : ""); }} className={fieldCls}>
          {places.map((p) => <option key={p.stopId} value={p.destination.id}>{dName(p.destination, locale)}</option>)}
        </select>
      </label>
      <label className="text-xs text-muted">{c.date}
        <select value={date} onChange={(e) => setDate(e.target.value)} className={fieldCls}>
          {dates.map((d) => <option key={d} value={d}>{formatDate(d, locale, { weekday: "short", day: "numeric", month: "short" })}</option>)}
        </select>
      </label>
      <label className="text-xs text-muted">{c.time}<input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={fieldCls} /></label>
      <label className="text-xs text-muted">{c.notes}<input maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} className={fieldCls} /></label>
      <div className="col-span-2 flex gap-2 sm:col-span-4">
        <Button type="submit" size="sm" className="rounded-sm">{c.save}</Button>
        <Button type="button" size="sm" variant="ghost" className="rounded-sm" onClick={onDone}>{c.cancel}</Button>
      </div>
    </form>
  );
}
