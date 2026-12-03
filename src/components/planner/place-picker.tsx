"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { destinations, destinationById } from "@/features/destinations/data";

/** Compact multi-select for places (search + chips). */
export function PlacePicker({ label, value, onChange, exclude = [] }: { label: string; value: string[]; onChange: (v: string[]) => void; exclude?: string[] }) {
  const { t, locale } = useI18n();
  const [q, setQ] = useState("");
  const hits = useMemo(() => {
    const n = q.trim().toLocaleLowerCase(locale);
    if (!n) return [];
    return destinations
      .filter((d) => !value.includes(d.id) && !exclude.includes(d.id) && [d.name.sv, d.name.en, d.country.sv, d.country.en].some((s) => s.toLocaleLowerCase(locale).includes(n)))
      .slice(0, 6);
  }, [q, value, exclude, locale]);
  return (
    <div>
      <p className="text-sm text-muted">{label}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {value.map((id) => (
          <span key={id} className="inline-flex items-center gap-1 rounded-full bg-forest py-1 pl-3 pr-1.5 text-sm text-ivory">
            {destinationById[id]?.name[locale] ?? id}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== id))} aria-label={`${t.app.builder.remove} ${destinationById[id]?.name[locale]}`} className="grid size-5 place-items-center rounded-full hover:bg-white/20">
              <X className="size-3" aria-hidden />
            </button>
          </span>
        ))}
      </div>
      <div className="relative mt-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.planner.searchPlace} aria-label={label} className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-night" />
        {hits.length > 0 && (
          <ul className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-md border border-line bg-paper shadow-lift">
            {hits.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => { onChange([...value, d.id]); setQ(""); }} className="flex w-full items-baseline justify-between px-3 py-2 text-left text-sm hover:bg-bg">
                  <span className="text-night">{d.name[locale]}</span>
                  <span className="text-xs text-muted">{d.country[locale]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
