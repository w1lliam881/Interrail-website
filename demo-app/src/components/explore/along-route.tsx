"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, Route } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import { gemsAlongTrip } from "@/features/explore/along-route";
import { priceSymbol } from "@/features/explore/meta";
import { addItemToTrip } from "@/features/demo/add-to-trip";
import { useTrips } from "@/features/trips/store";
import { tripStatus } from "@/features/trips/export";
import { toast } from "@/features/ui/toast";
import { SaveButton } from "@/components/actions/item-actions";
import { Photo } from "@/components/ui/photo";
import { StatusTag } from "@/components/ui/status-tag";
import { cn } from "@/lib/utils";
import { exploreCopy } from "./copy";

/** "Find Hidden Gems along my route": pick a trip → gems near stops or detours between them, one-click add. */
export function AlongRoute({ tripId, onTripChange }: { tripId: string | null; onTripChange: (id: string) => void }) {
  const c = useCopy(exploreCopy);
  const { locale } = useI18n();
  const router = useRouter();
  const trips = useTrips();
  const candidates = useMemo(() => (trips ?? []).filter((t) => tripStatus(t) !== "completed" && t.stops.length > 0), [trips]);
  const trip = candidates.find((t) => t.id === tripId) ?? candidates[0] ?? null;
  const list = useMemo(() => (trip ? gemsAlongTrip(trip) : []), [trip]);
  const name = (id: string) => destinationById[id]?.name[locale] ?? id;

  return (
    <section id="along" aria-labelledby="along-h" className="scroll-mt-40 overflow-hidden rounded-md border border-line bg-pine text-ink">
      <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[18rem_1fr]">
        <div>
          <p className="meta flex items-center gap-2 text-sand"><Route className="size-3.5" aria-hidden /> {c.topics.gems}</p>
          <h2 id="along-h" className="mt-2 font-serif text-3xl leading-tight text-night">{c.alongTitle}</h2>
          <p className="mt-2 text-sm text-ink/80">{c.alongBody}</p>
          {trips !== null && candidates.length === 0 ? (
            <div className="mt-5">
              <p className="text-sm text-ink/85">{c.alongNoTrips}</p>
              <Link href="/plan" className="mt-3 inline-flex h-10 items-center rounded-full bg-rail px-4 text-sm font-medium text-white hover:bg-rail-dark">{c.newTrip}</Link>
            </div>
          ) : (
            <label className="mt-5 block text-sm">
              <span className="meta text-muted">{c.alongPick}</span>
              <select value={trip?.id ?? ""} onChange={(e) => onTripChange(e.target.value)} className="mt-1.5 block w-full rounded-sm border border-line bg-paper px-3 py-2.5 text-night outline-none focus:border-rail">
                {candidates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </label>
          )}
          {trip && (
            <p className="mt-3 text-xs text-muted">
              {[trip.originId, ...trip.stops.map((s) => s.destinationId)].map(name).join(" → ")}
            </p>
          )}
          <p className="mt-4 flex items-center gap-2 text-xs text-muted"><StatusTag status="estimated" /> {c.alongNote}</p>
        </div>

        <div className="min-w-0">
          {trip && <p className="meta mb-3 text-muted">{c.alongCount(list.length)}</p>}
          {trip && list.length === 0 && <p className="rounded-sm border border-line p-5 text-sm text-ink/85">{c.alongNone}</p>}
          <ul className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1 sm:-mx-7 sm:px-7 lg:mx-0 lg:grid lg:grid-cols-2 lg:overflow-visible lg:px-0 xl:grid-cols-3">
            {list.map((x) => {
              const g = x.gem;
              const ref = { kind: "gem" as const, id: g.id };
              return (
                <li key={g.id} className="w-64 shrink-0 snap-start lg:w-auto">
                  <div className="h-full overflow-hidden rounded-sm bg-paper text-night">
                    <Link href={`/gems/${g.id}`} className="group block">
                      <div className="relative">
                        <Photo id={g.photo} alt={g.name[locale]} className="aspect-[16/10]" imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" sizes="260px" />
                        <span className="meta absolute left-2 top-2 rounded-full bg-paper/90 px-2 py-1 text-night">{x.where === "line" ? "↝" : "●"} {c.alongKm(x.km)}</span>
                      </div>
                      <div className="px-3 pt-3">
                        <p className="font-serif text-xl leading-tight group-hover:text-signal">{g.name[locale]}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {x.where === "line" && x.between ? c.alongBetween(name(x.between[0]), name(x.between[1])) : c.alongNear(name(x.nearDestinationId))}
                          {" · "}{priceSymbol(g.budget)}
                        </p>
                      </div>
                    </Link>
                    <div className="flex items-center justify-between gap-2 p-3">
                      {x.inTrip ? (
                        <Link href={`/trips/${trip!.id}?tab=activities`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-mint px-3.5 text-sm text-forest"><Check className="size-4" aria-hidden /> {c.alongInTrip}</Link>
                      ) : (
                        <button
                          onClick={() => {
                            const r = addItemToTrip(trip!.id, ref, locale);
                            if (r.ok) toast(c.alongAdded(trip!.name), { actionLabel: c.alongOpenTrip, action: () => router.push(`/trips/${trip!.id}?tab=activities`) });
                          }}
                          className={cn("inline-flex h-9 items-center gap-1.5 rounded-full bg-rail px-3.5 text-sm font-medium text-white hover:bg-rail-dark")}
                        >
                          <Plus className="size-4" aria-hidden /> {c.alongAdd}
                        </button>
                      )}
                      <SaveButton item={ref} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
