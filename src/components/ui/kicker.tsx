import { cn } from "@/lib/utils";

/**
 * Section kicker styled like a station sign: an optional platform number, a short rule and a label in mono caps.
 * One of the few recurring rail details – use it to open a section, not as decoration on every card.
 * `tone="light"` for use on photos and dark panels.
 */
export function Kicker({ children, no, tone = "default", className }: { children: React.ReactNode; no?: number | string; tone?: "default" | "light"; className?: string }) {
  const light = tone === "light";
  return (
    <p className={cn("meta flex items-center gap-3", light ? "text-cream" : "text-signal", className)}>
      {no !== undefined && (
        <span className={cn("grid h-5 min-w-5 place-items-center rounded-xs border px-1 tabular-nums", light ? "border-cream/60" : "border-signal/50")}>
          {typeof no === "number" ? String(no).padStart(2, "0") : no}
        </span>
      )}
      <span className={cn("h-px w-8", light ? "bg-cream/70" : "bg-current")} aria-hidden />
      <span>{children}</span>
    </p>
  );
}
