"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Clock, Gem } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import type { Trip } from "@/features/trips/schema";
import { destinationById } from "@/features/destinations/data";
import { activitiesFor, type ActivityCategory } from "@/features/hub/catalog";
import { Photo } from "@/components/ui/photo";
import { hubCopy } from "./copy";
import { Chip, DemoPrice, Rating, bookHref, useHubParams } from "./parts";
import { PlacePicker, tripPlaces } from "./stays-tab";

const CATS: ActivityCategory[] = ["tour", "museum", "excursion", "nature", "food", "local"];

export function ActivitiesTab({ trip }: { trip: Trip | null }) {
  const c = useCopy(hubCopy);
  const { locale } = useI18n();
  const { destination, set } = useHubParams();
  const places = tripPlaces(trip);
  const current = destination && destinationById[destination] ? destination : places[0] ?? "venice";
  const [cat, setCat] = useState<ActivityCategory | "all">("all");
  const all = useMemo(() => activitiesFor(current), [current]);
  const list = all.filter((a) => cat === "all" || a.category === cat);
  const currency = trip?.currency ?? (locale === "sv" ? "SEK" : "EUR");
  const d = destinationById[current];

  return (
    <div>
      <PlacePicker trip={trip} current={current} onPick={(id) => set({ destination: id })} />
      <div className="mt-6 border-b border-line pb-4">
        <h2 className="font-serif text-3xl text-night">{c.actTitle} · {d?.name[locale]}</h2>
        <div className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0" role="group" aria-label={c.type}>
          <Chip active={cat === "all"} onClick={() => setCat("all")}>{c.all}</Chip>
          {CATS.filter((k) => all.some((a) => a.category === k)).map((k) => (
            <Chip key={k} active={cat === k} onClick={() => setCat(k)}>{c.categories[k]}</Chip>
          ))}
        </div>
      </div>

      <ul className="divide-y divide-line">
        {list.map((a) => (
          <li key={a.id} className="grid grid-cols-[88px_1fr] gap-4 py-5 sm:grid-cols-[150px_1fr_auto] sm:gap-6">
            <div className="relative aspect-[4/3] overflow-hidden rounded-sm">
              <Photo id={a.photo} alt="" className="absolute inset-0" sizes="150px" />
            </div>
            <div className="min-w-0">
              <p className="meta flex items-center gap-1.5 text-sand">
                {a.gemId && <Gem className="size-3" aria-hidden />}
                {a.gemId ? c.gem : c.categories[a.category]} · {a.provider}
              </p>
              <h3 className="mt-1 font-serif text-xl leading-snug text-night">{a.title[locale]}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-ink">{a.body[locale]}</p>
              <p className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1"><Clock className="size-3" aria-hidden /> {c.hours(a.hours)}</span>
                <Rating value={a.rating} />
                {a.gemId && <Link href={`/gems/${a.gemId}`} className="underline-offset-2 hover:text-night hover:underline">{c.gem} →</Link>}
              </p>
            </div>
            <div className="col-span-2 flex items-center justify-between gap-3 sm:col-span-1 sm:flex-col sm:items-end sm:justify-start">
              {a.priceEur ? <DemoPrice eur={a.priceEur} currency={currency} suffix={c.perPerson} /> : <span className="text-sm text-forest-light">{c.free}</span>}
              <Link href={bookHref("activity", a.id, { trip: trip?.id })} className="inline-flex h-10 items-center rounded-full bg-rail px-4 text-sm font-medium text-white hover:bg-rail-dark" aria-label={`${c.book}: ${a.title[locale]}`}>
                {c.book}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
