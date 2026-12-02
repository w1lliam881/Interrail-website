"use client";

import { photos } from "@/features/destinations/photos";
import { useI18n } from "@/i18n/provider";

export default function CreditsPage() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-28 sm:px-8">
      <h1 className="font-serif text-5xl text-night">{t.credits.title}</h1>
      <p className="mt-4 text-ink/75">{t.credits.body}</p>
      <ul className="mt-10 divide-y divide-line border-y border-line">
        {Object.entries(photos).map(([id, p]) => (
          <li key={id} className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm">
            <span className="font-medium text-night">{id}</span>
            <span className="text-muted">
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
