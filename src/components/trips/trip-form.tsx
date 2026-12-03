"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/provider";
import { destinations } from "@/features/destinations/data";
import { currencyValues, preferenceValues, tripInputSchema, type Preference, type TripInput } from "@/features/trips/schema";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const field = "mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-night outline-none transition-colors focus:border-night";
const labelCls = "meta text-muted";

export function TripForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: TripInput;
  submitLabel: string;
  onSubmit: (v: TripInput) => void;
  onCancel?: () => void;
}) {
  const { t, locale } = useI18n();
  const f = t.app.form;
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof TripInput, string>>>({});
  const set = <K extends keyof TripInput>(k: K, val: TripInput[K]) => setV((p) => ({ ...p, [k]: val }));
  const togglePref = (p: Preference) => set("preferences", v.preferences.includes(p) ? v.preferences.filter((x) => x !== p) : [...v.preferences, p]);
  const sorted = [...destinations].sort((a, b) => a.name[locale].localeCompare(b.name[locale], locale));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = tripInputSchema.safeParse(v);
    if (!r.success) {
      const errs: typeof errors = {};
      for (const issue of r.error.issues) {
        const k = issue.path[0] as keyof TripInput;
        errs[k] = k === "name" ? f.errors.name : k === "startDate" ? f.errors.date : k === "budget" ? f.errors.budget : issue.message;
      }
      setErrors(errs);
      return;
    }
    onSubmit(r.data);
  };

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <label className="block">
        <span className={labelCls}>{f.name}</span>
        <input
          className={cn(field, "font-serif text-2xl")}
          value={v.name}
          placeholder={f.namePh}
          onChange={(e) => set("name", e.target.value)}
          aria-invalid={!!errors.name}
          maxLength={80}
          autoFocus
        />
        {errors.name && <span className="mt-1 block text-sm text-signal">{errors.name}</span>}
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className={labelCls}>{f.start}</span>
          <input type="date" className={field} value={v.startDate} onChange={(e) => set("startDate", e.target.value)} aria-invalid={!!errors.startDate} />
          {errors.startDate && <span className="mt-1 block text-sm text-signal">{errors.startDate}</span>}
        </label>
        <label className="block">
          <span className={labelCls}>{f.origin}</span>
          <select className={field} value={v.originId} onChange={(e) => set("originId", e.target.value)}>
            {sorted.map((d) => (
              <option key={d.id} value={d.id}>{d.name[locale]}, {d.country[locale]}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>{f.budget}</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            className={field}
            value={Number.isFinite(v.budget) ? v.budget : ""}
            onChange={(e) => set("budget", e.target.value === "" ? 0 : Number(e.target.value))}
            aria-invalid={!!errors.budget}
          />
          {errors.budget && <span className="mt-1 block text-sm text-signal">{errors.budget}</span>}
        </label>
        <label className="block">
          <span className={labelCls}>{t.planner.travellers}</span>
          <input type="number" min={1} max={20} className={field} value={v.travellers ?? 1} onChange={(e) => set("travellers", Math.min(20, Math.max(1, Number(e.target.value) || 1)))} />
        </label>
        <label className="block">
          <span className={labelCls}>{f.currency}</span>
          <select className={field} value={v.currency} onChange={(e) => set("currency", e.target.value as TripInput["currency"])}>
            {currencyValues.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      </div>
      <fieldset>
        <legend className={labelCls}>{f.prefs}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {preferenceValues.map((p) => {
            const on = v.preferences.includes(p);
            return (
              <button
                type="button"
                key={p}
                onClick={() => togglePref(p)}
                aria-pressed={on}
                className={cn("rounded-full border px-3.5 py-1.5 text-sm transition-colors", on ? "border-forest bg-forest text-ivory" : "border-line bg-surface text-ink hover:border-night/40")}
              >
                {t.app.prefs[p]}
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="flex gap-3 pt-2">
        <Button type="submit" variant="signal" size="lg">{submitLabel}</Button>
        {onCancel && <Button type="button" variant="ghost" size="lg" onClick={onCancel}>{f.cancel}</Button>}
      </div>
    </form>
  );
}
