"use client";

import { useMemo, useState } from "react";
import { BedDouble, ExternalLink, Plus, X } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { dName } from "@/features/destinations/util";
import type { Destination } from "@/features/destinations/data";
import { useDestinationDetails } from "@/features/destinations/use-details";
import { buildDays } from "@/features/trips/itinerary";
import { tripHealth } from "@/features/trips/health";
import { destinationById } from "@/features/destinations/data";
import { tripActions } from "@/features/trips/store";
import type { RoutePoint } from "@/features/trips/route";
import type { Stay, Trip } from "@/features/trips/schema";
import { stayLinks, wikiUrl } from "@/features/links/external";
import { getLeg } from "@/features/rail/engine";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { Button } from "@/components/ui/button";
import { StatusTag } from "@/components/ui/status-tag";
import { useHours } from "./route-insights";

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** The trip day by day, grouped by where you sleep: stays, travel days, plans and notes – all from the trip itself. */
export function DayByDay({ trip, route, onSelect, onStays, onTrain, labels }: {
  trip: Trip; route: RoutePoint[]; onSelect: (i: number) => void;
  /** Stays are managed in their own tab – here just one line per place. */
  onStays: () => void;
  onTrain: (stopIndex: number) => void;
  labels: { today: string; day: (n: number) => string; stayLine: (n: string) => string; noStayLine: string; manageStays: string; trainDetails: string };
}) {
  const { t, locale } = useI18n();
  const j = t.journey;
  const hours = useHours();
  const days = useMemo(() => buildDays(route), [route]);
  const today = new Date().toISOString().slice(0, 10);
  // Highlight today while travelling, otherwise day 1 of an upcoming trip.
  const focusDate = days.some((d) => d.date === today) ? today : days[0] && days[0].date > today ? days[0].date : null;
  if (!days.length) return <p className="mt-8 text-ink/70">{j.emptyDays}</p>;

  const groups: { stopIndex: number; days: typeof days }[] = [];
  for (const d of days) {
    const g = groups[groups.length - 1];
    if (g && g.stopIndex === d.stopIndex) g.days.push(d);
    else groups.push({ stopIndex: d.stopIndex, days: [d] });
  }

  return (
    <div className="mt-6 space-y-14">
      {groups.map((g, gi) => {
        const p = route[g.stopIndex];
        const city = dName(p.destination, locale);
        const stop = trip.stops.find((s) => s.id === p.stopId);
        return (
          <section key={`${g.stopIndex}-${g.days[0].date}`}>
            {g.stopIndex > 0 && (
              <button onClick={() => onSelect(g.stopIndex)} className="group relative block w-full overflow-hidden rounded-sm text-left text-white">
                <Photo id={p.destination.id} alt={city} className="[&>div]:aspect-[21/9]" imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 1024px) 100vw, 34rem" />
                <span className="absolute inset-0 bg-gradient-to-t from-shade/80 to-transparent" aria-hidden />
                <span className="absolute bottom-3 left-4 right-4 flex items-baseline justify-between gap-3">
                  <span className="font-serif text-3xl">{city}</span>
                  <span className="text-sm text-white/85">{t.story.nights(p.nights)}</span>
                </span>
              </button>
            )}
            {g.stopIndex > 0 && p.nights > 0 && (() => {
              const st = trip.stays.find((x) => x.destinationId === p.destination.id && x.bookingStatus !== "cancelled");
              return (
                <p className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-sm">
                  <span className={st ? "inline-flex items-center gap-2 text-ink" : "inline-flex items-center gap-2 text-signal"}>
                    <BedDouble className="size-4" aria-hidden /> {st ? labels.stayLine(st.name) : labels.noStayLine}
                  </span>
                  <button onClick={onStays} className="text-xs text-muted hover:text-night">{labels.manageStays} →</button>
                </p>
              );
            })()}
            <ol className="mt-3 divide-y divide-line">
              {g.days.map((d) => {
                const plans = trip.activities.filter((a) => a.destinationId === p.destination.id && a.date === d.date).sort((a, b) => a.time.localeCompare(b.time));
                const dayNo = days.indexOf(d) + 1;
                const focus = d.date === focusDate;
                return (
                  <li key={d.date} data-date={d.date} className={focus ? "-mx-3 grid grid-cols-[6.5rem_1fr] gap-4 rounded-sm border-l-2 border-rail bg-paper px-3 py-3.5 sm:grid-cols-[8rem_1fr]" : "grid grid-cols-[6.5rem_1fr] gap-4 py-3.5 sm:grid-cols-[8rem_1fr]"}>
                    <div>
                      <p className={focus ? "meta text-signal" : "meta text-muted"}>{focus && d.date === today ? labels.today : labels.day(dayNo)}</p>
                      <time dateTime={d.date} className="text-sm capitalize text-ink">{formatDate(d.date, locale, { weekday: "short", day: "numeric", month: "short" })}</time>
                    </div>
                    <div className="space-y-1.5">
                      {d.entries.filter((e) => !(e.kind === "depart" && d.entries.some((x) => x.kind === "arrive"))).map((e, k) => (
                        <p key={k} className={e.kind === "stay" ? "text-ink/75" : "text-night"}>
                          {e.kind === "depart" && j.departFrom(dName(e.city, locale))}
                          {e.kind === "arrive" && (e.passThrough ? j.passThrough(dName(e.city, locale)) : j.arriveFrom(dName(e.from, locale)))}
                          {e.kind === "arrive" && (() => {
                            const l = getLeg(e.from.id, e.city.id);
                            return (
                              <span className="text-muted"> · {hours(l.minutes[0], l.minutes[1])} <StatusTag status={l.status} className="ml-1" />{" "}
                                <button onClick={() => onTrain(g.stopIndex)} className="ml-1 text-xs text-muted underline decoration-line underline-offset-4 hover:text-night">{labels.trainDetails}</button>
                              </span>
                            );
                          })()}
                          {e.kind === "stay" && j.fullDay(dName(e.city, locale), e.dayNumber)}
                          {e.kind === "end" && j.endIn(dName(e.city, locale))}
                        </p>
                      ))}
                      {plans.map((a) => (
                        <p key={a.id} className="group flex items-start gap-2 text-sm text-ink">
                          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-rail" aria-hidden />
                          <span className="flex-1">
                            {a.time && <span className="mr-1.5 font-mono text-muted">{a.time}</span>}
                            {a.url ? <a href={a.url} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-4 hover:decoration-signal">{a.title}</a> : a.title}
                            {a.notes && <span className="block text-muted">{a.notes}</span>}
                          </span>
                          <button
                            onClick={() => {
                              const before = trip.activities;
                              tripActions.setActivities(trip.id, trip.activities.filter((x) => x.id !== a.id));
                              toast(t.itinerary.removed, { actionLabel: j.undo, action: () => tripActions.setActivities(trip.id, before) });
                            }}
                            className="text-muted hover:text-signal [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus:opacity-100"
                            aria-label={`${t.app.builder.remove} – ${a.title}`}
                          >
                            <X className="size-3.5" aria-hidden />
                          </button>
                        </p>
                      ))}
                      {g.stopIndex > 0 && <AddPlan tripId={trip.id} destinationId={p.destination.id} date={d.date} />}
                    </div>
                  </li>
                );
              })}
            </ol>
            {g.stopIndex > 0 && <Ideas trip={trip} dest={p.destination} firstDay={g.days[Math.min(1, g.days.length - 1)].date} />}
            {stop && <StopNotes tripId={trip.id} stopId={stop.id} initial={stop.note} label={j.notes(city)} placeholder={j.notesPh} />}
            {gi === 0 && <p className="mt-3 text-xs text-muted">{t.engine.legend}</p>}
          </section>
        );
      })}
      <Orphans trip={trip} route={route} />
    </div>
  );
}

const field = "mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-2 text-sm text-night outline-none focus:border-night";

export function StayBlock({ trip, dest, checkIn, checkOut }: { trip: Trip; dest: Destination; checkIn: string; checkOut: string }) {
  const { t, locale } = useI18n();
  const fd = (d: string) => formatDate(d, locale, { day: "numeric", month: "short" });
  const it = t.itinerary;
  const [adding, setAdding] = useState(false);
  const stays = trip.stays.filter((s) => s.destinationId === dest.id);
  return (
    <div className="mt-4 rounded-md border border-line bg-paper p-4">
      <p className="flex items-center gap-2 text-sm font-medium text-night"><BedDouble className="size-4 text-sage" aria-hidden /> {it.stay}</p>
      {stays.length === 0 && !adding && <p className="mt-1 text-sm text-muted">{it.noStay}</p>}
      {stays.map((s) => (
        <div key={s.id} className="group mt-2 flex items-start justify-between gap-3 text-sm">
          <div>
            <p className="text-night">{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-4 hover:decoration-signal">{s.name}</a> : s.name}</p>
            <p className="text-xs text-muted">{it.kinds[s.kind]} · {it.statuses[s.bookingStatus]}{s.checkIn && ` · ${fd(s.checkIn)} → ${s.checkOut ? fd(s.checkOut) : "?"}`}</p>
            {s.checkIn && s.bookingStatus !== "cancelled" && (s.checkIn !== checkIn || (s.checkOut && s.checkOut !== checkOut)) && (
              <p className="mt-1 text-xs text-signal" role="status">
                {it.stayMismatch(fd(checkIn), fd(checkOut))}{" "}
                {s.bookingStatus === "booked" ? it.stayBookedCheck : (
                  <button onClick={() => tripActions.saveStay(trip.id, { ...s, checkIn, checkOut })} className="font-medium text-night underline decoration-signal underline-offset-4">{it.useDates}</button>
                )}
              </p>
            )}
          </div>
          <button
            onClick={() => {
              const before = trip.stays;
              tripActions.setStays(trip.id, trip.stays.filter((x) => x.id !== s.id));
              toast(it.stayRemoved(s.name), { actionLabel: t.journey.undo, action: () => tripActions.setStays(trip.id, before) });
            }}
            className="text-muted hover:text-signal"
            aria-label={`${t.app.builder.remove} – ${s.name}`}
          ><X className="size-3.5" aria-hidden /></button>
        </div>
      ))}
      {adding ? (
        <StayForm initial={{ destinationId: dest.id, name: "", kind: "hostel", url: "", checkIn, checkOut, bookingStatus: "saved", notes: "" }} onDone={() => setAdding(false)} tripId={trip.id} />
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <button onClick={() => setAdding(true)} className="inline-flex items-center gap-1 text-night underline decoration-line underline-offset-4 hover:decoration-signal"><Plus className="size-3.5" aria-hidden /> {it.addStay}</button>
          <span className="text-muted">{it.findStay}:</span>
          {stayLinks(dest, { checkIn, checkOut, adults: trip.travellers }).map((l) => (
            <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-night hover:text-signal">
              {l.label} <ExternalLink className="size-3" aria-hidden />
            </a>
          ))}
        </div>
      )}
      <p className="mt-2 text-xs text-muted">{it.findStayNote}</p>
    </div>
  );
}

function StayForm({ initial, onDone, tripId }: { initial: Omit<Stay, "id">; onDone: () => void; tripId: string }) {
  const { t } = useI18n();
  const it = t.itinerary;
  const [v, setV] = useState(initial);
  const set = <K extends keyof Stay>(k: K, val: Stay[K]) => setV((x) => ({ ...x, [k]: val }));
  const urlOk = !v.url || /^https?:\/\/\S+$/.test(v.url);
  return (
    <form
      className="mt-3 grid grid-cols-2 gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!v.name.trim() || !urlOk) return;
        tripActions.saveStay(tripId, { ...v, name: v.name.trim() });
        onDone();
      }}
    >
      <label className="col-span-2 text-xs text-muted">{it.stayName}<input className={field} value={v.name} maxLength={200} onChange={(e) => set("name", e.target.value)} required autoFocus /></label>
      <label className="text-xs text-muted">{it.stayKind}
        <select className={field} value={v.kind} onChange={(e) => set("kind", e.target.value as Stay["kind"])}>
          {(["hostel", "hotel", "apartment", "budget", "other"] as const).map((k) => <option key={k} value={k}>{it.kinds[k]}</option>)}
        </select>
      </label>
      <label className="text-xs text-muted">{it.status}
        <select className={field} value={v.bookingStatus} onChange={(e) => set("bookingStatus", e.target.value as Stay["bookingStatus"])}>
          {(["saved", "booked", "cancelled"] as const).map((k) => <option key={k} value={k}>{it.statuses[k]}</option>)}
        </select>
      </label>
      <label className="text-xs text-muted">{it.checkIn}<input type="date" className={field} value={v.checkIn} onChange={(e) => set("checkIn", e.target.value)} /></label>
      <label className="text-xs text-muted">{it.checkOut}<input type="date" className={field} value={v.checkOut} onChange={(e) => set("checkOut", e.target.value)} /></label>
      <label className="col-span-2 text-xs text-muted">{it.url}<input className={field} value={v.url} maxLength={500} placeholder="https://" onChange={(e) => set("url", e.target.value)} aria-invalid={!urlOk} /></label>
      <div className="col-span-2 flex gap-2">
        <Button type="submit" size="sm">{it.save}</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>{it.cancel}</Button>
      </div>
    </form>
  );
}

function AddPlan({ tripId, destinationId, date }: { tripId: string; destinationId: string; date: string }) {
  const { t } = useI18n();
  const it = t.itinerary;
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-xs text-muted hover:text-night">
        <Plus className="size-3" aria-hidden /> {it.addPlan}
      </button>
    );
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        tripActions.saveActivity(tripId, { destinationId, date, title: title.trim(), time, notes: "", url: "", source: "user", refId: "" });
        setTitle("");
        setTime("");
        setOpen(false);
      }}
    >
      <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded-md border border-line bg-surface px-2 py-1.5 text-sm" aria-label={t.train.departs} />
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={it.planPh} maxLength={200} autoFocus className="min-w-0 flex-1 rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm" aria-label={it.addPlan} />
      <Button type="submit" size="sm">{it.save}</Button>
    </form>
  );
}

/** Notable places from Wikidata for this destination; one tap adds them as a plan. */
function Ideas({ trip, dest, firstDay }: { trip: Trip; dest: Destination; firstDay: string }) {
  const { t, locale } = useI18n();
  const it = t.itinerary;
  const details = useDestinationDetails(dest.id);
  const list = details?.attractions?.slice(0, 6) ?? [];
  if (!list.length) return null;
  return (
    <div className="mt-4">
      <p className="text-sm text-muted">{it.ideas}</p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {list.map((a) => {
          const added = trip.activities.some((x) => x.refId === a.qid);
          const title = a.label[locale];
          const url = a.wiki[locale] ?? a.wiki.en ?? "";
          return (
            <li key={a.qid}>
              <button
                disabled={added}
                onClick={() => {
                  tripActions.saveActivity(trip.id, { destinationId: dest.id, date: firstDay, title, time: "", notes: "", url, source: "wikidata", refId: a.qid });
                  toast(it.added(title));
                }}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1 text-sm text-ink transition-colors hover:border-night disabled:border-transparent disabled:bg-mint disabled:text-forest"
              >
                {added ? "✓" : <Plus className="size-3" aria-hidden />} {title}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-1.5 text-xs text-muted">{it.ideasNote}</p>
    </div>
  );
}

function StopNotes({ tripId, stopId, initial, label, placeholder }: { tripId: string; stopId: string; initial: string; label: string; placeholder: string }) {
  const [value, setValue] = useState(initial);
  return (
    <label className="mt-4 block">
      <span className="sr-only">{label}</span>
      <textarea
        value={value}
        maxLength={500}
        rows={2}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => value !== initial && tripActions.updateStop(tripId, stopId, { note: value })}
        className="w-full resize-y rounded-sm border border-transparent bg-paper px-3 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-line"
      />
    </label>
  );
}
export { wikiUrl };

/** Plans and stays that lost their place in the route – shown, never silently dropped. */
function Orphans({ trip, route }: { trip: Trip; route: RoutePoint[] }) {
  const { t, locale } = useI18n();
  const o = t.orphans;
  const { orphanPlans, orphanStays } = useMemo(() => tripHealth(trip), [trip]);
  if (!orphanPlans.length && !orphanStays.length) return null;
  const firstDay = (id: string) => route.find((p) => p.stopId && p.destination.id === id)?.arrival;
  const name = (id: string) => (destinationById[id] ? dName(destinationById[id], locale) : id);
  const readd = (id: string) => { tripActions.addStop(trip.id, id); toast(t.journey.added(name(id))); };
  return (
    <section className="rounded-md border border-signal/40 p-4" aria-labelledby="orphans-h">
      <h3 id="orphans-h" className="font-serif text-2xl text-night">{o.title}</h3>
      <p className="mt-1 text-sm text-ink/75">{o.body}</p>
      <ul className="mt-4 divide-y divide-line">
        {orphanPlans.map((a) => {
          const day = firstDay(a.destinationId);
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
              <span className="flex-1 text-ink"><span className="text-night">{a.title}</span> <span className="text-muted">· {name(a.destinationId)}{a.date && ` · ${formatDate(a.date, locale, { day: "numeric", month: "short" })}`}</span></span>
              {day ? (
                <button onClick={() => tripActions.saveActivity(trip.id, { ...a, date: day })} className="text-night underline decoration-line underline-offset-4 hover:decoration-signal">{o.moveTo(formatDate(day, locale, { day: "numeric", month: "short" }))}</button>
              ) : (
                <button onClick={() => readd(a.destinationId)} className="text-night underline decoration-line underline-offset-4 hover:decoration-signal">{o.readd(name(a.destinationId))}</button>
              )}
              <button onClick={() => tripActions.setActivities(trip.id, trip.activities.filter((x) => x.id !== a.id))} className="text-muted hover:text-signal">{o.remove}</button>
            </li>
          );
        })}
        {orphanStays.map((st) => (
          <li key={st.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
            <BedDouble className="size-4 text-muted" aria-hidden />
            <span className="flex-1 text-ink"><span className="text-night">{st.name}</span> <span className="text-muted">· {name(st.destinationId)}</span></span>
            <button onClick={() => readd(st.destinationId)} className="text-night underline decoration-line underline-offset-4 hover:decoration-signal">{o.readd(name(st.destinationId))}</button>
            <button onClick={() => tripActions.setStays(trip.id, trip.stays.filter((x) => x.id !== st.id))} className="text-muted hover:text-signal">{o.remove}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
