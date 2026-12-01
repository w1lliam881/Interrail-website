import { cn } from "@/lib/utils";

/** Section with a departure-board kicker and a serif heading – hairlines instead of boxes. */
export function Section({ kicker, title, aside, children, className, id }: {
  kicker?: string; title?: string; aside?: React.ReactNode; children: React.ReactNode; className?: string; id?: string;
}) {
  return (
    <section id={id} className={cn("border-t border-line pt-6 first:border-t-0 first:pt-0", className)} aria-label={title ?? kicker}>
      {(kicker || title || aside) && (
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div>
            {kicker && <p className="meta text-signal">{kicker}</p>}
            {title && <h2 className="mt-1 font-serif text-2xl leading-tight text-night sm:text-3xl">{title}</h2>}
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export const linkCls = "text-sm text-night underline decoration-line underline-offset-4 hover:decoration-signal";
export const fieldCls = "mt-1 w-full rounded-sm border border-line bg-surface px-2.5 py-2 text-sm text-night outline-none focus:border-night";
