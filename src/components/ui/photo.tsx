import Image from "next/image";
import { photos } from "@/features/destinations/photos";
import { cn } from "@/lib/utils";

/**
 * Locally hosted, credited photograph. `credit` renders a small magazine-style caption.
 * The wrapper must define the size (e.g. aspect ratio or fixed height).
 */
export function Photo({
  id,
  alt,
  className,
  imgClassName,
  sizes = "(max-width: 768px) 100vw, 50vw",
  priority,
  credit,
  creditLabel = "Foto",
  caption,
}: {
  id: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
  credit?: "overlay" | "below";
  creditLabel?: string;
  caption?: string;
}) {
  const p = photos[id];
  const creditText = p ? `${creditLabel}: ${p.artist} · ${p.license}` : "";
  return (
    <figure className={cn(credit === "below" ? "" : "relative", className)}>
      <div className={cn("relative h-full w-full overflow-hidden bg-mint", credit === "below" && "h-auto")}>
        {p ? (
          <Image src={p.src} alt={alt} fill sizes={sizes} priority={priority} quality={85} className={cn("object-cover", imgClassName)} />
        ) : (
          // No verified photo yet: a calm typographic placeholder instead of a stock or wrong image.
          <div className="@container absolute inset-0 flex items-end bg-[linear-gradient(160deg,var(--color-paper),var(--color-line))] p-[8%] text-earth" role={alt ? "img" : undefined} aria-label={alt || undefined}>
            <svg viewBox="0 0 28 20" className="absolute right-[8%] top-[10%] h-[14%] max-h-6 w-auto opacity-40" aria-hidden>
              <path d="M2 6h24M2 14h24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M7 3v14M14 3v14M21 3v14" stroke="#B87559" strokeWidth="2" strokeLinecap="round" />
            </svg>
            {alt && !priority && <span className="font-serif text-[clamp(0.55rem,11cqw,2.25rem)] leading-tight">{alt}</span>}
          </div>
        )}
      </div>
      {credit === "overlay" && p && (
        <figcaption className="meta pointer-events-none absolute bottom-2 right-3 hidden max-w-[80%] truncate sm:block text-right text-white/75 [text-shadow:0_1px_3px_rgb(0_0_0/0.6)]">
          {caption ? `${caption} — ` : ""}
          {creditText}
        </figcaption>
      )}
      {credit === "below" && p && (
        <figcaption className="meta mt-2 text-muted">
          {caption && <span className="text-ink">{caption} · </span>}
          {creditText}
        </figcaption>
      )}
    </figure>
  );
}
