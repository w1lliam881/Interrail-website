import { cn } from "@/lib/utils";

/** Status tone mirrors the spec: confirmed / estimated / unavailable / planned. */
type Tone = "confirmed" | "estimated" | "unavailable" | "planned" | "neutral";

const tones: Record<Tone, string> = {
  confirmed: "bg-mint text-forest",
  estimated: "bg-sand/30 text-[#7a5a2c]",
  unavailable: "bg-line text-muted",
  planned: "bg-surface text-forest-light border border-line",
  neutral: "bg-bg text-ink border border-line",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}
      {...props}
    />
  );
}
