"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { destinationById } from "@/features/destinations/data";
import { tripActions } from "@/features/trips/store";
import type { TripInput } from "@/features/trips/schema";
import { optimiseOrder } from "@/features/rail/engine";
import { toast } from "@/features/ui/toast";
import { TripForm } from "@/components/trips/trip-form";
import { DestinationBrowser } from "@/components/trips/destination-picker";
import { Button } from "@/components/ui/button";

function defaultStart() {
  const d = new Date();
  d.setDate(d.getDate() + 60);
  return d.toISOString().slice(0, 10);
}

/** New trip in two calm steps: the basics, then the places that tempt you (ordered by the route engine). */
export default function NewTripPage() {
  return (
    <Suspense>
      <NewTrip />
    </Suspense>
  );
}

function NewTrip() {
  const { t, locale } = useI18n();
  const w = t.wizard;
  const router = useRouter();
  const [input, setInput] = useState<TripInput | null>(null);
  const params = useSearchParams();
  const [picked, setPicked] = useState<string[]>(() => {
    const add = params.get("add");
    return add && destinationById[add] ? [add] : [];
  });

  const create = (ids: string[]) => {
    if (!input) return;
    const trip = tripActions.create(input);
    const others = ids.filter((id) => id !== input.originId);
    const order = optimiseOrder(input.originId, others, "balanced");
    const nights = input.preferences.includes("slow") ? 3 : 2;
    order.forEach((i) => tripActions.addStop(trip.id, others[i], nights));
    router.push(`/app/trips/${trip.id}`);
    if (others.length > 1) toast(w.ordered(others.length));
  };

  return (
    <AnimatePresence mode="wait">
      {!input ? (
        <motion.div key="s1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -20 }} className="mx-auto max-w-2xl px-4 py-10 sm:px-8 md:py-14">
          <h1 className="mb-8 font-serif text-5xl text-night">{t.app.form.title}</h1>
          <TripForm
            initial={input ?? { name: "", startDate: defaultStart(), originId: "stockholm", budget: 0, currency: locale === "sv" ? "SEK" : "EUR", preferences: [] }}
            submitLabel={`${w.next} →`}
            onCancel={() => router.back()}
            onSubmit={setInput}
          />
        </motion.div>
      ) : (
        <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="mx-auto max-w-6xl px-4 py-10 sm:px-8 md:py-14">
          <button onClick={() => setInput(null)} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-night">
            <ArrowLeft className="size-4" aria-hidden /> {w.back}
          </button>
          <h1 className="mt-4 font-serif text-5xl text-night">{w.step2Title}</h1>
          <p className="mt-3 max-w-xl text-ink/75">{w.step2Body}</p>
          <div className="mt-8">
            <DestinationBrowser
              inRoute={new Set(picked)}
              onAdd={(id) => setPicked((p) => [...p, id])}
              onRemove={(id) => setPicked((p) => p.filter((x) => x !== id))}
              addedLabel={w.chosen}
            />
          </div>
          <div className="sticky bottom-20 z-20 mt-10 flex flex-wrap items-center justify-between gap-3 rounded-full bg-night py-2 pl-6 pr-2 text-white shadow-lift md:bottom-6">
            <span className="text-sm">{w.selected(picked.length)}</span>
            <div className="flex items-center gap-2">
              <button onClick={() => create([])} className="px-3 text-sm text-white/70 hover:text-white">{w.skip}</button>
              <Button variant="signal" onClick={() => create(picked)} disabled={!picked.length}>{w.create}</Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
