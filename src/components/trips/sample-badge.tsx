"use client";

import { useI18n } from "@/i18n/provider";
import { cn } from "@/lib/utils";

export function SampleBadge({ className, light }: { className?: string; light?: boolean }) {
  const { t } = useI18n();
  return (
    <span title={t.sampleNote} className={cn("meta inline-flex items-center rounded-full border px-2 py-0.5", light ? "border-white/40 text-white/85" : "border-sand bg-sand/20 text-[#7a5a2c]", className)}>
      {t.sample}
    </span>
  );
}
