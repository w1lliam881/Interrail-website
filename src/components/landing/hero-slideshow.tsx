"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { photos } from "@/features/destinations/photos";
import { cn } from "@/lib/utils";

export type Slide = { id: string; caption: string };

const INTERVAL = 10_000;

/**
 * Cinematic hero: slow crossfade + gentle zoom between full-bleed photos.
 * Only the current, previous and next images are mounted (next is preloaded).
 * Pauses when the tab is hidden; no autoplay or zoom with reduced motion.
 */
export function HeroSlideshow({ slides, labels }: { slides: Slide[]; labels: { pause: string; play: string; show: (n: number) => string; credit: string; prev: string; next: string } }) {
  // Read the motion preference only after mount so server and client render the same markup.
  const prefersReduced = useReducedMotion();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const reduce = hydrated && !!prefersReduced;
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const running = !paused && !hidden && !reduce;

  const go = useCallback((i: number) => {
    setIndex((cur) => {
      if (i === cur) return cur;
      setPrev(cur);
      return i;
    });
  }, []);

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => go((index + 1) % slides.length), INTERVAL);
    return () => clearTimeout(t);
  }, [index, running, go, slides.length]);

  useEffect(() => {
    const on = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);

  const next = (index + 1) % slides.length;
  const mounted = new Set([index, next, ...(prev !== null ? [prev] : [])]);
  const current = slides[index];
  const p = photos[current.id];

  return (
    <div className="absolute inset-0">
      {slides.map((s, i) => {
        if (!mounted.has(i)) return null;
        const ph = photos[s.id];
        if (!ph) return null;
        const active = i === index;
        return (
          <div
            key={s.id}
            aria-hidden={!active}
            className={cn("absolute inset-0 transition-opacity ease-in-out", reduce ? "duration-300" : "duration-[1800ms]", active ? "opacity-100" : "opacity-0")}
            onTransitionEnd={() => !active && i === prev && setPrev(null)}
          >
            <Image
              src={ph.src}
              alt={active ? s.caption : ""}
              fill
              priority={i === 0}
              sizes="100vw"
              className={cn(
                "object-cover will-change-transform",
                !reduce && "transition-transform duration-[12000ms] ease-out",
                active || reduce ? "scale-100" : "scale-[1.07]",
              )}
            />
          </div>
        );
      })}

      {/* Controls (bottom left) and caption/credit (bottom right) */}
      <div className="absolute inset-x-0 bottom-6 z-10 sm:bottom-8">
        <div className="mx-auto flex max-w-7xl flex-col-reverse items-start gap-1 px-4 sm:px-8 md:flex-row md:items-end md:justify-between md:gap-6">
          <div className="flex items-center gap-3 text-white">
            <span className="meta whitespace-nowrap tabular-nums text-white/80" aria-live="polite">{index + 1} / {slides.length}</span>
            <button onClick={() => go((index - 1 + slides.length) % slides.length)} aria-label={labels.prev} className="grid size-8 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white">
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <button onClick={() => go((index + 1) % slides.length)} aria-label={labels.next} className="grid size-8 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white">
              <ChevronRight className="size-4" aria-hidden />
            </button>
            <div className="flex items-center gap-1.5" role="group">
              {slides.map((s, i) => (
                <button key={s.id} onClick={() => go(i)} aria-label={labels.show(i + 1)} aria-current={i === index} className="relative h-6 w-6 sm:w-10">
                  <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 overflow-hidden bg-white/30">
                    <span
                      key={`${index}-${running}`}
                      className={cn("absolute inset-y-0 left-0 bg-white", i < index ? "w-full" : i === index ? "" : "w-0")}
                      style={i === index ? (running ? { animation: `slide-progress ${INTERVAL}ms linear forwards` } : { width: "100%" }) : undefined}
                    />
                  </span>
                </button>
              ))}
            </div>
            {!reduce && (
              <button onClick={() => setPaused((v) => !v)} aria-label={paused ? labels.play : labels.pause} className="grid size-8 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white">
                {paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
              </button>
            )}
          </div>
          <p className="meta max-w-[80vw] truncate text-white/65 md:max-w-sm md:whitespace-normal md:text-right">
            {current.caption}
            {p && <span className="hidden text-white/60 md:block">{labels.credit}: {p.artist} · {p.license}</span>}
            {p && <span className="text-white/50 md:hidden"> · {p.artist}</span>}
          </p>
        </div>
      </div>
    </div>
  );
}
