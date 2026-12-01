"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { destinationById } from "@/features/destinations/data";
import type { Gem } from "@/features/demo/types";
import { priceSymbol } from "@/features/explore/meta";
import { SaveButton } from "@/components/actions/item-actions";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { exploreCopy } from "./copy";

/** Compact gem card used on destination, gem and story pages. */
export function GemCard({ gem, km, className, tall }: { gem: Gem; km?: number; className?: string; tall?: boolean }) {
  const c = useCopy(exploreCopy);
  const { locale } = useI18n();
  const d = destinationById[gem.destinationId];
  return (
    <div className={cn("group relative", className)}>
      <Link href={`/gems/${gem.id}`} className="block">
        <Photo id={gem.photo} alt={gem.name[locale]} className={cn("overflow-hidden rounded-sm", tall ? "aspect-[3/4]" : "aspect-[4/3]")} imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" sizes="(max-width: 640px) 50vw, 25vw" />
        <p className="mt-3 text-xs text-signal">{c.gemCategory[gem.category]}{km !== undefined ? ` · ${km < 1 ? c.alongKm(0) : `≈ ${km} km`}` : ""}</p>
        <p className="mt-1 font-serif text-xl leading-tight text-night group-hover:text-signal">{gem.name[locale]}</p>
        <p className="truncate text-xs text-muted">{d ? d.name[locale] : gem.cc} · {priceSymbol(gem.budget)}</p>
      </Link>
      <SaveButton item={{ kind: "gem", id: gem.id }} tone="light" className="absolute right-1.5 top-1.5 size-9 bg-shade/45 backdrop-blur" />
    </div>
  );
}
