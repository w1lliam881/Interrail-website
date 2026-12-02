"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Pencil, Share2 } from "lucide-react";
import { formatCurrency, formatDate, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { tripActions } from "@/features/trips/store";
import { tripEndDate, type RoutePoint } from "@/features/trips/route";
import { tripProgress } from "@/features/trips/health";
import { estimateTrip } from "@/features/trips/estimate";
import { tripStatus } from "@/features/trips/export";
import { daysUntil, tripDayNumber } from "@/features/trips/select";
import { daysBetween, planShift } from "@/features/trips/dates";
import type { Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { Photo } from "@/components/ui/photo";
import { AvatarStack } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { wsCopy } from "./workspace-copy";
import { TripMenu } from "./trip-menu";
import { TripForm } from "./trip-form";
import { ShareTripDialog } from "./share-trip-dialog";

/** Trip header: name (editable), dates, travellers, length, destinations, estimated budget, progress, saved state. */
export function WorkspaceHeader({ trip, route }: { trip: Trip; route: RoutePoint[] }) {
  const { t, locale } = useI18n();
  const c = useCopy(wsCopy);
  const [shareOpen, setShareOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const nights = trip.stops.reduce((a, s) => a + s.nights, 0);
  const end = tripEndDate(trip);
  const est = useMemo(() => estimateTrip(trip), [trip]);
  const progress = useMemo(() => tripProgress(trip), [trip]);
  const status = tripStatus(trip);
  const dayNo = tripDayNumber(trip);
  const cover = trip.cover || route[1]?.destination.id || route[0]?.destination.id || "";
  const money = (n: number) => formatCurrency(n, trip.currency, locale);
  const statusLine =
    status === "ongoing" && dayNo ? c.dayOf(dayNo, nights + 1)
    : status === "upcoming" ? c.countdown(daysUntil(trip.startDate))
    : c.status[status];

  return (
    <header className="border-b border-line">
      <div className="mx-auto max-w-[100rem] px-4 pb-6 pt-5 sm:px-8 lg:pt-7">
        <div className="flex items-center justify-between gap-4">
          <Link href="/trips" className="meta inline-flex items-center gap-1.5 text-muted hover:text-night">
            <ArrowLeft className="size-3.5" aria-hidden /> {c.back}
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <SavedState updatedAt={trip.updatedAt} />
            <button onClick={() => setShareOpen(true)} className="inline-flex items-center gap-1.5 rounded-sm border border-line px-3 py-1.5 text-sm text-night hover:border-night/50">
              <Share2 className="size-3.5" aria-hidden /> <span className="hidden sm:inline">{c.share}</span>
            </button>
            <button onClick={() => setEditOpen(true)} className="hidden rounded-sm border border-line px-3 py-1.5 text-sm text-night hover:border-night/50 sm:inline-flex">
              {c.editDetails}
            </button>
            <TripMenu trip={trip} />
          </div>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-[9rem_1fr] sm:items-end lg:grid-cols-[11rem_1fr]">
          {cover && <Photo id={cover} alt="" className="hidden aspect-[4/5] sm:block [&>div]:rounded-sm" sizes="176px" priority />}
          <div className="min-w-0">
            <p className="meta flex flex-wrap items-center gap-x-3 gap-y-1 text-signal">
              <span>{statusLine}</span>
              {trip.group && <span className="text-muted">· {c.group}</span>}
            </p>
            <TripName trip={trip} />
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-4 sm:grid-cols-3 xl:flex xl:flex-wrap xl:gap-x-10">
              <Fact label={c.labels.dates}>
                {formatDate(trip.startDate, locale, { day: "numeric", month: "short" })} – {formatDate(end, locale, { day: "numeric", month: "short", year: "numeric" })}
              </Fact>
              <Fact label={c.labels.travellers}>
                {trip.group ? (
                  <span className="inline-flex items-center gap-2">
                    <AvatarStack ids={trip.group.members.filter((m) => m.status === "joined").map((m) => m.userId)} size={22} />
                    {c.travellers(trip.travellers)}
                  </span>
                ) : c.travellers(trip.travellers)}
              </Fact>
              <Fact label={c.labels.length}>{c.days(nights + 1)} · {t.story.nights(nights)}</Fact>
              <Fact label={c.labels.destinations}>{c.destinations(trip.stops.length)}</Fact>
              <Fact label={c.estBudget}>
                ≈ {money(est.total)}
                {trip.budget > 0 && <span className={cn("ml-1.5 text-xs", est.total > trip.budget ? "text-signal" : "text-muted")}>/ {money(trip.budget)}</span>}
              </Fact>
              {status !== "completed" && <div className="col-span-2 sm:col-span-1 xl:min-w-48">
                <dt className="meta text-muted">{c.progress(Math.round(progress.pct * 100))}</dt>
                <dd className="mt-2 flex gap-1" aria-hidden>
                  {progress.steps.map((s) => (
                    <span key={s.id} title={c.progressSteps[s.id]} className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                      <span className="block h-full bg-rail transition-[width] duration-500" style={{ width: `${s.value * 100}%` }} />
                    </span>
                  ))}
                </dd>
              </div>}
            </dl>
            <button onClick={() => setEditOpen(true)} className="mt-3 text-sm text-muted underline decoration-line underline-offset-4 hover:text-night sm:hidden">{c.editDetails}</button>
          </div>
        </div>
      </div>
      <ShareTripDialog trip={trip} open={shareOpen} onClose={() => setShareOpen(false)} />
      <EditDialog trip={trip} open={editOpen} onClose={() => setEditOpen(false)} />
    </header>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="meta text-muted">{label}</dt>
      <dd className="mt-1 text-sm text-night">{children}</dd>
    </div>
  );
}

function TripName({ trip }: { trip: Trip }) {
  const c = useCopy(wsCopy);
  const [editing, setEditing] = useState(false);
  const [v, setV] = useState(trip.name);
  useEffect(() => setV(trip.name), [trip.name]);
  const save = () => {
    const name = v.trim().slice(0, 80);
    if (name && name !== trip.name) tripActions.update(trip.id, { name });
    else setV(trip.name);
    setEditing(false);
  };
  if (editing)
    return (
      <input
        autoFocus
        value={v}
        maxLength={80}
        aria-label={c.rename}
        onChange={(e) => setV(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") { setV(trip.name); setEditing(false); }
        }}
        className="mt-1 w-full border-b border-rail bg-transparent font-serif text-4xl leading-tight text-night outline-none sm:text-5xl"
      />
    );
  return (
    <h1 className="group mt-1 font-serif text-4xl leading-[1.05] text-night sm:text-5xl">
      <button onClick={() => setEditing(true)} className="text-left" aria-label={`${c.rename}: ${trip.name}`}>
        {trip.name}
        <Pencil className="ml-3 inline size-4 align-middle text-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100" aria-hidden />
      </button>
    </h1>
  );
}

/** Quiet autosave indicator: everything is saved locally on each change. */
function SavedState({ updatedAt }: { updatedAt: string }) {
  const c = useCopy(wsCopy);
  const [busy, setBusy] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setBusy(true);
    const id = setTimeout(() => setBusy(false), 700);
    return () => clearTimeout(id);
  }, [updatedAt]);
  return (
    <span className="meta mr-1 inline-flex items-center gap-1.5 text-muted" aria-live="polite" data-saved={busy ? "saving" : "saved"}>
      {busy ? <span className="size-1.5 animate-pulse rounded-full bg-sand" aria-hidden /> : <Check className="size-3.5 text-forest-light" aria-hidden />}
      {busy ? c.saving : c.saved}
    </span>
  );
}

function EditDialog({ trip, open, onClose }: { trip: Trip; open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const c = useCopy(wsCopy);
  const j = t.journey;
  return (
    <Dialog open={open} onClose={onClose} title={c.edit.title} size="lg">
      {open && (
        <TripForm
          initial={{ name: trip.name, startDate: trip.startDate, originId: trip.originId, budget: trip.budget, currency: trip.currency, preferences: trip.preferences, travellers: trip.travellers }}
          submitLabel={t.app.form.save}
          onCancel={onClose}
          onSubmit={(v) => {
            const days = v.startDate !== trip.startDate ? daysBetween(trip.startDate, v.startDate) : 0;
            tripActions.update(trip.id, v);
            onClose();
            if (!days) return toast(j.saved);
            const { patch, moved, booked } = planShift(trip, days);
            // Offer – never force – to move the user's own dated plans along with the trip.
            if (moved > 0) toast(j.datesMoved(days, moved, booked), { actionLabel: j.moveToo, action: () => tripActions.update(trip.id, patch) });
            else if (booked > 0) toast(j.checkBooked(booked));
            else toast(j.saved);
          }}
        />
      )}
    </Dialog>
  );
}
