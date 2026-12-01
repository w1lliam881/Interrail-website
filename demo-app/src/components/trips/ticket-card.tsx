"use client";

import { Copy, X } from "lucide-react";
import { formatCurrency, formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import type { Booking } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { cn } from "@/lib/utils";
import { wsCopy } from "./workspace-copy";

/**
 * A booking as a ticket / voucher: what, when, reference, price, status.
 * Travel Hub demo bookings carry a visible "Demo" label – they are fictional.
 */
export function TicketCard({ booking: b, onRemove, compact = false }: { booking: Booking; onRemove?: () => void; compact?: boolean }) {
  const { locale } = useI18n();
  const c = useCopy(wsCopy).doc;
  const dest = b.destinationId ? destinationById[b.destinationId] : null;
  const fd = (d: string) => formatDate(d, locale, { weekday: "short", day: "numeric", month: "short" });
  const cancelled = b.status === "cancelled";
  return (
    <article className={cn("group relative grid overflow-hidden rounded-sm border border-line bg-paper sm:grid-cols-[1fr_13rem]", cancelled && "opacity-60")} data-booking={b.kind}>
      <div className={cn("min-w-0 p-4", !compact && "sm:p-5")}>
        <p className="meta flex flex-wrap items-center gap-x-2 text-muted">
          <span>{c.kinds[b.kind]}</span>
          {dest && <span>· {dName(dest, locale)}</span>}
          {b.demo && <span className="rounded-sm border border-signal/60 px-1.5 text-signal" title={c.demoNote}>{c.demo}</span>}
        </p>
        <h3 className={cn("mt-1.5 font-serif leading-snug text-night", compact ? "text-lg" : "text-xl")}>{b.title}</h3>
        {(b.provider || b.guests > 0) && (
          <p className="mt-1 text-sm text-muted">{[b.provider, b.guests > 0 ? c.guests(b.guests) : ""].filter(Boolean).join(" · ")}</p>
        )}
        {b.notes && !compact && <p className="mt-2 whitespace-pre-line text-sm text-ink/80">{b.notes}</p>}
      </div>
      {/* Stub */}
      <div className="relative border-t border-dashed border-line px-4 py-3 sm:border-l sm:border-t-0 sm:py-4">
        <span className="absolute -left-2 -top-2 hidden size-4 rounded-full border border-line bg-deep sm:block" aria-hidden />
        <span className="absolute -bottom-2 -left-2 hidden size-4 rounded-full border border-line bg-deep sm:block" aria-hidden />
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm sm:grid-cols-1">
          {b.date && (
            <div>
              <dt className="meta text-muted">{b.endDate ? `${fd(b.date)} →` : b.time ? b.time : ""}</dt>
              <dd className="capitalize text-night">{b.endDate ? fd(b.endDate) : fd(b.date)}</dd>
            </div>
          )}
          {b.reference && (
            <div>
              <dt className="meta text-muted">{c.ref}</dt>
              <dd>
                <button
                  onClick={() => navigator.clipboard?.writeText(b.reference).then(() => toast(c.copied), () => toast(c.copied))}
                  className="inline-flex items-center gap-1.5 font-mono text-sm text-night hover:text-signal"
                  aria-label={`${c.copy} ${b.reference}`}
                >
                  {b.reference} <Copy className="size-3 text-muted" aria-hidden />
                </button>
              </dd>
            </div>
          )}
          <div>
            <dt className="meta text-muted">{c.statuses[b.status]}</dt>
            <dd className="text-night">{b.price > 0 ? formatCurrency(b.price, b.currency, locale) : "–"}</dd>
          </div>
        </dl>
      </div>
      {onRemove && (
        <button onClick={onRemove} className="absolute right-2 top-2 grid size-7 place-items-center rounded-sm text-muted hover:text-signal [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus:opacity-100" aria-label={`${c.kinds[b.kind]} – ${b.title}`}>
          <X className="size-4" aria-hidden />
        </button>
      )}
    </article>
  );
}
