"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Remote photo with a soft gradient fallback if the image fails to load. */
export function Photo({ src, alt, className, sizes = "(max-width: 768px) 100vw, 33vw", priority }: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br from-forest-light via-sage to-sand", className)}>
      {!failed && (
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" onError={() => setFailed(true)} />
      )}
    </div>
  );
}
