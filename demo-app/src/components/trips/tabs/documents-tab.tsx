"use client";

import Link from "next/link";
import { useState } from "react";
import { Ticket } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { passById } from "@/features/pass/catalog";
import { tripActions } from "@/features/trips/store";
import { toast } from "@/features/ui/toast";
import { wsCopy } from "../workspace-copy";
import { TicketCard } from "../ticket-card";
import { BookingsView } from "../bookings-view";
import { usePassName } from "../pass-section";
import type { WorkspaceCtx } from "../trip-workspace";
import { Section, linkCls } from "./ui";

/** Documents: every booking as a ticket/voucher (demo bookings labelled), the pass, own references and notes. */
export function DocumentsTab({ trip, go }: WorkspaceCtx) {
  const { locale } = useI18n();
  const c = useCopy(wsCopy);
  const d = c.doc;
  const passName = usePassName();
  const demoBookings = trip.bookings.filter((b) => b.demo).sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999") || a.time.localeCompare(b.time));
  const pass = trip.pass ? passById[trip.pass.type] : null;

  return (
    <div className="space-y-12 pb-16">
      <Section kicker={d.title} aside={<Link href={`/hub?trip=${trip.id}`} className={linkCls}>{d.openHub} →</Link>}>
        <p className="max-w-xl text-sm text-ink/80">{d.intro}</p>
        <p className="meta mt-2 text-signal">{d.demoNote}</p>
        {demoBookings.length === 0 ? (
          <p className="mt-5 text-sm text-muted">{d.none}</p>
        ) : (
          <div className="mt-5 space-y-3">
            {demoBookings.map((b) => (
              <TicketCard
                key={b.id}
                booking={b}
                onRemove={() => {
                  const before = trip.bookings;
                  tripActions.setBookings(trip.id, trip.bookings.filter((x) => x.id !== b.id));
                  toast(removedMsg(locale), { actionLabel: c.ov.undo, action: () => tripActions.setBookings(trip.id, before) });
                }}
              />
            ))}
          </div>
        )}
      </Section>

      <Section kicker={d.pass}>
        {pass && trip.pass ? (
          <div className="flex items-start gap-4 border-y border-line py-4">
            <Ticket className="mt-1 size-5 text-signal" aria-hidden />
            <div>
              <p className="font-serif text-xl text-night">{passName(pass)}</p>
              <p className="text-sm text-muted">
                {trip.pass.validFrom ? d.validFrom(formatDate(trip.pass.validFrom, locale, { day: "numeric", month: "long", year: "numeric" })) : ""}
                {trip.pass.notes && ` · ${trip.pass.notes}`}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">{d.noPass} <button onClick={() => go("transport")} className={linkCls}>{c.tabs.transport} →</button></p>
        )}
      </Section>

      <Section kicker={d.own}>
        <BookingsView trip={trip} />
      </Section>

      <Section kicker={d.notes}>
        <Notes tripId={trip.id} initial={trip.notes} />
      </Section>
    </div>
  );
}

const removedMsg = (locale: "sv" | "en") => (locale === "sv" ? "Bokningen togs bort" : "Booking removed");

function Notes({ tripId, initial }: { tripId: string; initial: string }) {
  const d = useCopy(wsCopy).doc;
  const [v, setV] = useState(initial);
  return (
    <textarea
      value={v}
      rows={6}
      maxLength={4000}
      placeholder={d.notesPh}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => {
        if (v !== initial) {
          tripActions.update(tripId, { notes: v });
          toast(d.notesSaved);
        }
      }}
      className="w-full resize-y rounded-sm border border-line bg-surface px-3 py-2.5 text-sm leading-relaxed text-ink outline-none focus:border-night"
    />
  );
}
