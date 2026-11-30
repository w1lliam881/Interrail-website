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
        {p && <Image src={p.src} alt={alt} fill sizes={sizes} priority={priority} className={cn("object-cover", imgClassName)} />}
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
