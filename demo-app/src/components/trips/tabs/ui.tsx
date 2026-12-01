import { cn } from "@/lib/utils";

/** A section of a tab: a serif heading, an optional action, hairline rules instead of boxes. */
export function Section({ kicker, title, aside, children, className, id }: {
  /** Short heading (rendered as a quiet serif heading). */
  kicker?: string; title?: string; aside?: React.ReactNode; children: React.ReactNode; className?: string; id?: string;
}) {
  const heading = title ?? kicker;
  return (
    <section id={id} className={cn("border-t border-line pt-6 first:border-t-0 first:pt-0", className)} aria-label={heading}>
      {(heading || aside) && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          {heading && <h2 className={cn("font-serif leading-tight text-night", title ? "text-3xl" : "text-2xl")}>{heading}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export const linkCls = "text-sm text-night underline decoration-line underline-offset-4 hover:decoration-signal";
export const fieldCls = "mt-1 w-full rounded-sm border border-line bg-surface px-2.5 py-2 text-sm text-night outline-none focus:border-night";
