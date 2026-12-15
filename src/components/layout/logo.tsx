import Link from "next/link";
import { cn } from "@/lib/utils";

/** Mark: a front-on locomotive in a single stroke; wordmark in Playfair. */
export function TrainMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden>
      <path d="M7 22V10.5C7 7.5 10 5 16 5s9 2.5 9 5.5V22a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7 15h18M11 9.5h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="11.5" cy="19.5" r="1.3" fill="var(--color-terracotta)" />
      <circle cx="20.5" cy="19.5" r="1.3" fill="var(--color-terracotta)" />
      <path d="M10 25l-2.5 3M22 25l2.5 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className={cn("group flex items-center gap-2.5", light ? "text-white" : "text-night")} aria-label="On The Rail">
      <TrainMark className="size-8 transition-transform duration-300 group-hover:-translate-y-0.5" />
      <span className="whitespace-nowrap font-serif text-[1.3rem] leading-none tracking-[-0.01em] sm:text-[1.45rem]">
        On The Rail
      </span>
    </Link>
  );
}
