"use client";

import { useI18n, type Locale } from "./provider";

/**
 * Feature-local copy. Each feature keeps its Swedish + English strings next to its code:
 *   const copy = defineCopy({ sv: { title: "Utforska" }, en: { title: "Explore" } });
 *   const c = useCopy(copy);
 * The English object must have the same shape as the Swedish one (checked by TypeScript).
 */
export function defineCopy<T>(c: { sv: T; en: NoInfer<T> }) {
  return c;
}
export function useCopy<T>(c: { sv: T; en: T }): T {
  const { locale } = useI18n();
  return c[locale];
}

/** A bilingual string from the demo content. */
export type L10n = { sv: string; en: string };
export const tr = (v: L10n | string | undefined, locale: Locale) => (v === undefined ? "" : typeof v === "string" ? v : v[locale]);
