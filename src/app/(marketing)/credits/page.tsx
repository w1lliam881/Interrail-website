"use client";

import { photos } from "@/features/destinations/photos";
import { destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { useI18n } from "@/i18n/provider";

/** The file name on Wikimedia Commons, readable: "File:Lago_Bianco.jpg" → "Lago Bianco". */
function commonsTitle(url: string) {
  const file = decodeURIComponent(url.split("/").pop() ?? "").replace(/^File:/, "");
  return file.replace(/\.[a-z]+$/i, "").replace(/_/g, " ");
}

export default function CreditsPage() {
  const { t, locale } = useI18n();
  const rows = Object.entries(photos)
    .map(([id, p]) => ({ id, p, label: destinationById[id] ? dName(destinationById[id], locale) : commonsTitle(p.source) }))
    .sort((a, b) => a.label.localeCompare(b.label, locale));
  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-8 md:pt-16">
      <h1 className="font-serif text-5xl text-night">{t.credits.title}</h1>
      <p className="mt-4 text-ink">{t.credits.body}</p>
      <ul className="mt-10 divide-y divide-line border-y border-line">
        {rows.map(({ id, p, label }) => (
          <li key={id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-sm">
            <span className="min-w-0 font-medium text-night [overflow-wrap:anywhere]">{label}</span>
            <span className="min-w-0 text-muted [overflow-wrap:anywhere]">
              {t.credits.by}: {p.artist} · {p.license} ·{" "}
              <a href={p.source} className="underline decoration-line underline-offset-2 hover:text-signal" target="_blank" rel="noreferrer">
                {t.credits.source}
              </a>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
