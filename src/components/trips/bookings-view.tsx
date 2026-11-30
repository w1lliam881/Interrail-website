"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BedDouble, Copy, FileText, Mountain, Plus, Ticket, TrainFront, X, Package } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { useAuth } from "@/features/auth/provider";
import { tripActions } from "@/features/trips/store";
import { bookingKinds, type Booking, type BookingKind, type Trip } from "@/features/trips/schema";
import { ACCEPTED, deleteDocument, openDocument, uploadDocument } from "@/features/bookings/files";
import { toast } from "@/features/ui/toast";
import { Button } from "@/components/ui/button";

const icons: Record<BookingKind, typeof Ticket> = { train: TrainFront, accommodation: BedDouble, activity: Mountain, pass: Ticket, other: Package };

/** Booking vault: references, notes and private documents per trip. */
export function BookingsView({ trip }: { trip: Trip }) {
  const { t, locale } = useI18n();
  const bk = t.bookings;
  const [adding, setAdding] = useState(false);
  const pendingDelete = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const sorted = [...trip.bookings].sort((a, z) => (a.date || "9999").localeCompare(z.date || "9999"));

  const remove = (b: Booking) => {
    const before = trip.bookings;
    tripActions.setBookings(trip.id, trip.bookings.filter((x) => x.id !== b.id));
    // The file is deleted only once the undo window has passed.
    if (b.filePath) pendingDelete.current.set(b.id, setTimeout(() => deleteDocument(b.filePath), 7000));
    toast(bk.removed, {
      actionLabel: t.journey.undo,
      action: () => {
        clearTimeout(pendingDelete.current.get(b.id));
        tripActions.setBookings(trip.id, before);
      },
    });
  };

  return (
    <section className="mt-6" aria-label={bk.tab}>
      <p className="text-ink/75">{bk.intro}</p>
      <div className="mt-6">
        <AnimatePresence initial={false} mode="wait">
          {adding ? (
            <motion.div key="f" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <BookingForm trip={trip} onDone={() => setAdding(false)} />
            </motion.div>
          ) : (
            <motion.div key="b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Button variant="signal" onClick={() => setAdding(true)}><Plus className="size-4" aria-hidden /> {bk.add}</Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {sorted.length === 0 ? (
        <p className="mt-6 text-sm text-muted">{bk.empty}</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {sorted.map((b) => {
            const Icon = icons[b.kind];
            return (
              <li key={b.id} className="group relative rounded-md border border-line bg-paper p-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-mint text-forest"><Icon className="size-4" aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted">{bk.kinds[b.kind]}{b.date && ` · ${formatDate(b.date, locale, { weekday: "short", day: "numeric", month: "short" })}`}</p>
                    <p className="font-serif text-xl leading-snug text-night">{b.title}</p>
                    {b.reference && (
                      <button
                        onClick={() => navigator.clipboard?.writeText(b.reference).then(() => toast(bk.copied))}
                        className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-bg px-2.5 py-1 font-mono text-sm text-ink hover:bg-line"
                        aria-label={`${bk.copy} ${b.reference}`}
                      >
                        {b.reference} <Copy className="size-3 text-muted" aria-hidden />
                      </button>
                    )}
                    {b.notes && <p className="mt-2 whitespace-pre-line text-sm text-ink/80">{b.notes}</p>}
                    {b.filePath && (
                      <button onClick={() => openDocument(b.filePath)} className="mt-2 inline-flex items-center gap-1.5 text-sm text-night underline decoration-line underline-offset-4 hover:decoration-signal">
                        <FileText className="size-4" aria-hidden /> {b.fileName || bk.open}
                      </button>
                    )}
                  </div>
                  <button onClick={() => remove(b)} className="text-muted hover:text-signal [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus:opacity-100" aria-label={`${t.app.builder.remove} – ${b.title}`}>
                    <X className="size-4" aria-hidden />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-4 text-xs text-muted">{bk.privacy}</p>
    </section>
  );
}

const field = "mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-2 text-sm text-night outline-none focus:border-night";

function BookingForm({ trip, onDone }: { trip: Trip; onDone: () => void }) {
  const { t } = useI18n();
  const bk = t.bookings;
  const { user, enabled } = useAuth();
  const canUpload = enabled && !!user;
  const [kind, setKind] = useState<BookingKind>("train");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!title.trim()) return setError(bk.errors.title);
    setBusy(true);
    try {
      let filePath = "", fileName = "";
      if (file && canUpload) ({ path: filePath, name: fileName } = await uploadDocument(trip.id, file));
      tripActions.saveBooking(trip.id, { kind, title: title.trim(), date, reference: reference.trim(), notes: notes.trim(), filePath, fileName });
      onDone();
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      setError(code === "too_large" ? bk.errors.too_large : code === "type" ? bk.errors.type : bk.errors.generic);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-md bg-paper p-4" noValidate>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-muted">{bk.kind}
          <select className={field} value={kind} onChange={(e) => setKind(e.target.value as BookingKind)}>
            {bookingKinds.map((k) => <option key={k} value={k}>{bk.kinds[k]}</option>)}
          </select>
        </label>
        <label className="text-xs text-muted">{bk.date}<input type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="col-span-2 text-xs text-muted">{bk.title}<input className={field} placeholder={bk.titlePh} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></label>
        <label className="col-span-2 text-xs text-muted">{bk.reference}<input className={`${field} font-mono`} maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} /></label>
        <label className="col-span-2 text-xs text-muted">{bk.notes}<textarea rows={2} className={field} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        <div className="col-span-2 text-xs text-muted">
          {canUpload ? (
            <label>{bk.file}
              <input type="file" accept={ACCEPTED.join(",")} onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm text-ink file:mr-3 file:rounded-full file:border-0 file:bg-night file:px-3 file:py-1.5 file:text-sm file:text-white" />
            </label>
          ) : (
            <p>{bk.fileLocal}</p>
          )}
        </div>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-signal">{error}</p>}
      <div className="mt-4 flex gap-2">
        <Button type="submit" size="sm" disabled={busy}>{busy ? bk.uploading : bk.save}</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>{bk.cancel}</Button>
      </div>
    </form>
  );
}
