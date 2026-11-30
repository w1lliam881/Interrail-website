import Link from "next/link";
import { TrainFront } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ href = "/", light = false, name }: { href?: string; light?: boolean; name: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2", light ? "text-white" : "text-forest")}>
      <span className={cn("grid size-8 place-items-center rounded-xl", light ? "bg-white/15" : "bg-forest text-white")}>
        <TrainFront className="size-4" aria-hidden />
      </span>
      <span className="font-serif text-xl">{name}</span>
    </Link>
  );
}
