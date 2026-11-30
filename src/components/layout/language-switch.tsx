"use client";

import { useI18n, type Locale } from "@/i18n/provider";
import { cn } from "@/lib/utils";

export function LanguageSwitch({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <div role="group" aria-label={t.language} className={cn("inline-flex rounded-full border border-line bg-surface p-0.5 text-xs font-medium", className)}>
      {(["sv", "en"] as Locale[]).map((l) => (
        <button
          key={l}
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          className={cn("rounded-full px-2.5 py-1 uppercase transition-colors", locale === l ? "bg-forest text-white" : "text-muted hover:text-forest")}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
