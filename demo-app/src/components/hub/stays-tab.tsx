"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, MapPin } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import type { Trip } from "@/features/trips/schema";
import { destinationById } from "@/features/destinations/data";
import { demoPrice, staysFor, type StayType } from "@/features/hub/catalog";
import { stayWindow } from "@/features/hub/book";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { hubCopy } from "./copy";
import { Chip, DemoPrice, DestinationSelect, Rating, bookHref, fieldClass, labelClass, useHubParams } from "./parts";

/** Destinations of the trip that have nights (where you need somewhere to sleep). */
export function tripPlaces(trip: Trip | null) {
  if (!trip) return [];
  return [...new Set(trip.stops.filter((s) => s.nights > 0 && destinationById[s.destinationId]).map((s) => s.destinationId))];
}

export function PlacePicker({ trip, current, onPick, extra }: { trip: Trip | null; current: string; onPick: (id: string) => void; extra?: (id: string) => React.ReactNode }) {
  const c = useCopy(hubCopy);
  const { locale } = useI18n();
  const places = tripPlaces(trip);
  const other = !places.includes(current);
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end">
      {places.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0" role="group" aria-label={c.destination}>
          {places.map((id) => (
            <Chip key={id} active={id === current} onClick={() => onPick(id)}>
              {destinationById[id].name[locale]}
              {extra?.(id)}
            </Chip>
          ))}
        </div>
      )}
      <label className={cn(labelClass, "md:ml-auto md:w-64")}>
        {c.otherPlace}
        <DestinationSelect value={other ? current : ""} onChange={(id) => id && onPick(id)} placeholder="—" />
      </label>
    </div>
  );
}

export function StaysTab({ trip }: { trip: Trip | null }) {
  const c = useCopy(hubCopy);
  const { locale } = useI18n();
  const { destination, set } = useHubParams();
  const places = tripPlaces(trip);
  const missing = (id: string) => !!trip && !trip.stays.some((s) => s.destinationId === id && s.bookingStatus !== "cancelled");
  const current = destination && destinationById[destination] ? destination : places.find(missing) ?? places[0] ?? "venice";
  const [type, setType] = useState<StayType | "all">("all");
  const [max, setMax] = useState(0);
  const currency = trip?.currency ?? (locale === "sv" ? "SEK" : "EUR");
  const all = useMemo(() => staysFor(current), [current]);
  const prices = all.map((s) => demoPrice(s.nightEur, currency));
  const steps = [...new Set([0, ...[0.35, 0.6, 1].map((q) => niceCeil(Math.max(...prices, 0) * q, currency))])].filter((v, i, a) => !i || v > a[i - 1]);
  const list = all.filter((s) => (type === "all" || s.type === type) && (!max || demoPrice(s.nightEur, currency) <= max));
  const win = trip ? stayWindow(trip, current) : null;
  const d = destinationById[current];

  return (
    <div>
      <PlacePicker
        trip={trip}
        current={current}
        onPick={(id) => set({ destination: id })}
        extra={(id) => (missing(id) ? <span className="size-1.5 rounded-full bg-rail" aria-label={c.needsStay} /> : <Check className="size-3.5 opacity-70" aria-label={c.hasStay} />)}
      />

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="font-serif text-3xl text-night">{c.staysTitle} · {d?.name[locale]}</h2>
          <p className="mt-1 text-sm text-muted">
            {d?.country[locale]}
            {win && <> · {c.nightsInTrip(win.nights)} · <span className={missing(current) ? "text-signal" : "text-forest-light"}>{missing(current) ? c.needsStay : c.hasStay}</span></>}
          </p>
        </div>
        <div className="flex min-w-0 max-w-full flex-wrap items-end gap-3">
          <div className="flex min-w-0 max-w-full gap-1.5 overflow-x-auto [scrollbar-width:none]" role="group" aria-label={c.type}>
            <Chip active={type === "all"} onClick={() => setType("all")}>{c.all}</Chip>
            {(["hotel", "hostel", "apartment", "guesthouse"] as StayType[]).map((t) => (
              <Chip key={t} active={type === t} onClick={() => setType(t)}>{c.stayTypes[t]}</Chip>
            ))}
          </div>
          <label className={cn(labelClass, "w-40")}>{c.maxPrice}
            <select value={max} onChange={(e) => setMax(Number(e.target.value))} className={fieldClass}>
              {steps.map((v) => <option key={v} value={v}>{v ? `≤ ${v.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB")} ${currency}` : c.any}</option>)}
            </select>
          </label>
        </div>
      </div>

      {list.length === 0 ? (
        <p className="mt-6 text-muted">{c.noStays}</p>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {list.map((s) => (
            <li key={s.id} className="group overflow-hidden rounded-md border border-line bg-paper transition-colors hover:border-night/40">
              <div className="grid grid-cols-[112px_1fr] sm:grid-cols-[170px_1fr]">
                <div className="relative min-h-36">
                  <Photo id={s.photo} alt="" className="absolute inset-0" sizes="170px" />
                  <span className="meta absolute left-2 top-2 rounded-full bg-paper/90 px-2 py-1 text-night">{c.stayTypes[s.type]}</span>
                </div>
                <div className="flex min-w-0 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-xl leading-tight text-night">{s.name}</h3>
                    <Rating value={s.rating} />
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted"><MapPin className="size-3" aria-hidden /> {s.area[locale]} · {c.reviews(s.reviews)}</p>
                  <p className="mt-2 line-clamp-2 text-sm text-ink">{s.blurb[locale]}</p>
                  <p className="mt-2 flex flex-wrap gap-1">
                    {s.amenities.map((a) => <span key={a} className="rounded-full bg-surface px-2 py-0.5 text-[11px] text-ink">{c.amenities[a]}</span>)}
                  </p>
                  <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                    <DemoPrice eur={s.nightEur} currency={currency} suffix={s.type === "hostel" ? `${c.perPerson} ${c.perNight}` : c.perNight} className="items-start" />
                    <Link href={bookHref("stay", s.id, { trip: trip?.id })} className="inline-flex h-10 items-center rounded-full bg-rail px-4 text-sm font-medium text-white hover:bg-rail-dark" aria-label={`${c.book}: ${s.name}`}>
                      {c.book}
                    </Link>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function niceCeil(v: number, currency: string) {
  const step = currency === "SEK" || currency === "NOK" || currency === "DKK" ? 250 : 25;
  return Math.max(step, Math.ceil(v / step) * step);
}
