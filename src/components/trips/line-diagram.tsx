"use client";

import { formatDate, useI18n } from "@/i18n/provider";
import { haversineKm, type RoutePoint } from "@/features/trips/route";
import { dCountry, dName } from "@/features/destinations/util";
import { cn } from "@/lib/utils";

/** Read-only railway line diagram: stations as stops, distance between them. */
export function LineDiagram({ points, className, compact = false }: { points: RoutePoint[]; className?: string; compact?: boolean }) {
  const { t, locale } = useI18n();
  return (
    <ol className={cn("relative", className)}>
      {points.map((p, i) => {
        const prev = points[i - 1];
        const km = prev ? Math.round(haversineKm(prev.destination, p.destination) / 10) * 10 : 0;
        return (
          <li key={(p.stopId ?? "origin") + i} className="relative">
            {prev && (
              <div className="relative ml-[7px] border-l-2 border-night py-2 pl-6">
                <p className="meta text-muted">{t.app.builder.segment(km)}</p>
              </div>
            )}
            <div className="flex items-start gap-4">
              <span
                className={cn(
                  "relative z-10 mt-1.5 size-4 shrink-0 rounded-full border-[3px] border-night",
                  i === 0 ? "bg-paper" : i === points.length - 1 ? "bg-signal border-signal" : "bg-night",
                )}
                aria-hidden
              />
              <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <p className={cn("font-serif leading-tight text-night", compact ? "text-xl" : "text-2xl")}>{dName(p.destination, locale)}</p>
                  <p className="meta mt-0.5 text-muted">
                    {dCountry(p.destination, locale)}
                    {i === 0 ? ` · ${t.app.builder.origin}` : ` · ${t.story.nights(p.nights)}`}
                  </p>
                </div>
                <p className="meta shrink-0 text-ink">{formatDate(p.arrival, locale, { day: "numeric", month: "short" })}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
