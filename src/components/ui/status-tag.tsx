"use client";

import { useI18n } from "@/i18n/provider";
import type { DataStatus } from "@/features/data/status";
import { cn } from "@/lib/utils";

const tone: Record<DataStatus, string> = {
  verified: "text-forest-light",
  user: "text-forest-light",
  indicative: "text-[#7a5a2c]",
  estimated: "text-signal",
  unavailable: "text-muted",
};

/** Small, consistent label telling the user how much to trust a value. Hover/focus shows the explanation. */
export function StatusTag({ status, className }: { status: DataStatus; className?: string }) {
  const { t } = useI18n();
  return (
    <span title={t.status.help[status]} className={cn("inline-flex items-center gap-1 text-xs", tone[status], className)}>
      <span className={cn("size-1.5 rounded-full bg-current")} aria-hidden />
      {t.status.label[status]}
    </span>
  );
}
