"use client";

import { useCallback, useMemo } from "react";
import { destinations } from "@/features/destinations/data";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Info, Star } from "lucide-react";
import { formatCurrency, useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { demoPrice, type HubKind } from "@/features/hub/catalog";
import { cn } from "@/lib/utils";
import { hubCopy } from "./copy";

export type HubTab = "transport" | "stays" | "activities" | "bookings";
export const HUB_TABS: HubTab[] = ["transport", "stays", "activities", "bookings"];

/** Reads and writes the Hub's URL context (?tab, ?trip, ?destination). */
export function useHubParams() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tabParam = sp.get("tab") as HubTab | null;
  const tab: HubTab = tabParam && HUB_TABS.includes(tabParam) ? tabParam : "transport";
  const set = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(sp.toString());
      for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [sp, router, pathname],
  );
  return { tab, tripId: sp.get("trip"), destination: sp.get("destination"), get: (k: string) => sp.get(k), set };
}

export function bookHref(kind: HubKind, id: string, params: Record<string, string | number | null | undefined> = {}) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== null && v !== undefined && v !== "") q.set(k, String(v));
  const s = q.toString();
  return `/hub/book/${kind}/${encodeURIComponent(id)}${s ? `?${s}` : ""}`;
}

export function fmtMinutes(m: number) {
  const h = Math.floor(m / 60), min = Math.round(m % 60);
  return h ? `${h} h${min ? ` ${String(min).padStart(2, "0")}` : ""}` : `${min} min`;
}
export const fmtRange = (r: [number, number]) => (Math.abs(r[1] - r[0]) < 10 ? fmtMinutes(r[0]) : `${fmtMinutes(r[0])}–${fmtMinutes(r[1])}`);

/** A fictional demo price in the given currency, always visibly marked as a demo price. */
export function DemoPrice({ eur, currency, suffix, className, prefix }: { eur: number; currency: string; suffix?: string; className?: string; prefix?: string }) {
  const { locale } = useI18n();
  const c = useCopy(hubCopy);
  return (
    <span className={cn("inline-flex flex-col items-end leading-tight", className)}>
      <span className="font-mono text-base text-night tabular-nums">
        {prefix && <span className="mr-1 text-xs text-muted">{prefix}</span>}
        {formatCurrency(demoPrice(eur, currency), currency, locale)}
        {suffix && <span className="ml-1 text-xs text-muted">{suffix}</span>}
      </span>
      <span className="meta text-[10px] text-sand">{c.demoPrice}</span>
    </span>
  );
}

export function Rating({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 font-mono text-xs text-forest", className)}>
      <Star className="size-3" fill="currentColor" aria-hidden /> {value.toFixed(1)}
    </span>
  );
}

export function DemoNotice({ className, children }: { className?: string; children?: React.ReactNode }) {
  const c = useCopy(hubCopy);
  return (
    <p role="note" className={cn("flex items-start gap-2 rounded-md border border-sand/40 bg-paper px-3.5 py-2.5 text-sm text-ink", className)}>
      <Info className="mt-0.5 size-4 shrink-0 text-sand" aria-hidden />
      <span>{children ?? c.demoNotice}</span>
    </p>
  );
}

export function Chip({ active, onClick, children, className }: { active?: boolean; onClick?: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors",
        active ? "border-night bg-night text-paper" : "border-line bg-paper text-night hover:border-night",
        className,
      )}
    >
      {children}
    </button>
  );
}

export const fieldClass = "mt-1.5 block w-full rounded-md border border-line bg-paper px-3 py-2.5 text-sm text-night outline-none focus:border-night";
export const labelClass = "block text-sm text-muted";


/** Native select over the whole catalogue (accessible, works well on mobile). */
export function DestinationSelect({ value, onChange, id, className, placeholder }: { value: string; onChange: (id: string) => void; id?: string; className?: string; placeholder?: string }) {
  const { locale } = useI18n();
  const sorted = useMemo(() => [...destinations].sort((a, b) => a.name[locale].localeCompare(b.name[locale], locale)), [locale]);
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cn(fieldClass, className)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {sorted.map((d) => (
        <option key={d.id} value={d.id}>{d.name[locale]} · {d.country[locale]}</option>
      ))}
    </select>
  );
}
