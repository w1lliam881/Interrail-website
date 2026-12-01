"use client";

import { useI18n, type Locale } from "@/i18n/provider";
import { cn } from "@/lib/utils";

export function LanguageSwitch({ className, light = false }: { className?: string; light?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <div role="group" aria-label={t.language} className={cn("meta flex items-center gap-1", light ? "text-white/70" : "text-muted", className)}>
      {(["sv", "en"] as Locale[]).map((l, i) => (
        <span key={l} className="flex items-center gap-1">
          {i > 0 && <span aria-hidden>/</span>}
          <button
            onClick={() => setLocale(l)}
            aria-pressed={locale === l}
            className={cn("px-0.5 py-1 transition-colors", locale === l ? (light ? "text-white" : "text-night") : "hover:text-signal")}
          >
            {l}
          </button>
        </span>
      ))}
    </div>
  );
}
