"use client";

import { useRouter } from "next/navigation";
import { useI18n } from "@/i18n/provider";
import { tripActions } from "@/features/trips/store";
import { TripForm } from "@/components/trips/trip-form";

function defaultStart() {
  const d = new Date();
  d.setDate(d.getDate() + 60);
  return d.toISOString().slice(0, 10);
}

export default function NewTripPage() {
  const { t, locale } = useI18n();
  const router = useRouter();
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-8">
      <h1 className="mb-8 border-b border-night pb-5 font-serif text-5xl text-night">{t.app.form.title}</h1>
      <TripForm
        initial={{ name: "", startDate: defaultStart(), originId: "stockholm", budget: 0, currency: locale === "sv" ? "SEK" : "EUR", preferences: [] }}
        submitLabel={t.app.form.create}
        onCancel={() => router.back()}
        onSubmit={(v) => router.push(`/app/trips/${tripActions.create(v).id}`)}
      />
    </div>
  );
}
