import Link from "next/link";
import { cn } from "@/lib/utils";

/** Wordmark: two rails + serif name. */
export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className={cn("group flex items-center gap-2.5", light ? "text-white" : "text-night")} aria-label="On The Rail">
      <svg viewBox="0 0 28 20" className="h-4 w-6" aria-hidden>
        <path d="M2 6h24M2 14h24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M7 3v14M14 3v14M21 3v14" stroke="#B34A25" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="whitespace-nowrap font-serif text-[1.2rem] leading-none tracking-tight sm:text-[1.35rem]">
        On The <em className="italic">Rail</em>
      </span>
    </Link>
  );
}
