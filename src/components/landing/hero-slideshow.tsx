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

      {/* Caption, credit and controls (bottom right) */}
      <div className="absolute bottom-4 right-4 z-10 flex flex-col items-end gap-2 sm:bottom-6 sm:right-8">
        <p className="meta hidden text-right text-white/60 sm:block" aria-live="polite">
          {current.caption}
          {p && <span className="text-white/60"> · {labels.credit}: {p.artist}</span>}
        </p>
        <div className="flex items-center gap-3">
          <button onClick={() => go((index - 1 + slides.length) % slides.length)} aria-label={labels.prev} className="grid size-8 place-items-center rounded-full border border-white/30 text-white/80 transition-colors hover:bg-white/10">
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <div className="flex items-center gap-1.5" role="group">
            {slides.map((s, i) => (
              <button
                key={s.id}
                onClick={() => go(i)}
                aria-label={labels.show(i + 1)}
                aria-current={i === index}
                className="group relative h-6 w-7 sm:w-9"
              >
                <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 overflow-hidden rounded-full bg-white/30">
                  <span
                    key={`${index}-${running}`}
                    className={cn("absolute inset-y-0 left-0 bg-white", i < index ? "w-full" : i === index ? "" : "w-0")}
                    style={i === index ? (running ? { animation: `slide-progress ${INTERVAL}ms linear forwards` } : { width: "100%" }) : undefined}
                  />
                </span>
              </button>
            ))}
          </div>
          <button onClick={() => go((index + 1) % slides.length)} aria-label={labels.next} className="grid size-8 place-items-center rounded-full border border-white/30 text-white/80 transition-colors hover:bg-white/10">
            <ChevronRight className="size-4" aria-hidden />
          </button>
          {!reduce && (
            <button
              onClick={() => setPaused((v) => !v)}
              aria-label={paused ? labels.play : labels.pause}
              className="grid size-8 place-items-center rounded-full border border-white/30 text-white/80 transition-colors hover:bg-white/10"
            >
              {paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
