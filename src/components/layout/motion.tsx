"use client";

import { MotionConfig } from "framer-motion";

/** One place that makes every framer-motion animation follow the visitor's reduced-motion setting. */
export function Motion({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
