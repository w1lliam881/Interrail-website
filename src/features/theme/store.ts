"use client";

import { useSyncExternalStore } from "react";

/**
 * Light ("Warm Earth"), dark ("Warm Earth Dark") or automatic (follows the device).
 * The resolved theme is a `data-theme` attribute on <html>; all colours are CSS variables (globals.css),
 * so switching is instant and needs no reload. Saved in localStorage for everyone and, when signed in,
 * in the account (auth user metadata) – see features/auth/provider.
 */
export type ThemePref = "light" | "dark" | "auto";
export type Theme = "light" | "dark";
export const THEME_KEY = "otr-theme";
export const themePrefs: ThemePref[] = ["light", "dark", "auto"];
export const isThemePref = (v: unknown): v is ThemePref => v === "light" || v === "dark" || v === "auto";

/** Runs before first paint (inline in <head>) so the page never flashes the wrong theme. */
export const themeScript = `(function(){var p="light";try{var s=localStorage.getItem("${THEME_KEY}");if(s==="light"||s==="dark"||s==="auto")p=s}catch(e){}var d=p==="dark"||(p==="auto"&&window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.setAttribute("data-theme",d?"dark":"light");r.setAttribute("data-theme-pref",p)})()`;

const listeners = new Set<() => void>();
const media = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null);

function readPref(): ThemePref {
  if (typeof document === "undefined") return "light";
  const p = document.documentElement.getAttribute("data-theme-pref");
  return isThemePref(p) ? p : "light";
}
function resolve(p: ThemePref): Theme {
  return p === "dark" || (p === "auto" && !!media()?.matches) ? "dark" : "light";
}
function apply(p: ThemePref) {
  const r = document.documentElement;
  r.setAttribute("data-theme-pref", p);
  r.setAttribute("data-theme", resolve(p));
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", resolve(p) === "dark" ? "#1b2922" : "#D8CBB5");
  listeners.forEach((l) => l());
}

let watching = false;
function subscribe(l: () => void) {
  listeners.add(l);
  if (!watching && typeof window !== "undefined") {
    watching = true;
    // Automatic: follow the device as it changes.
    media()?.addEventListener("change", () => { if (readPref() === "auto") apply("auto"); });
    // Another tab changed it.
    window.addEventListener("storage", (e) => { if (e.key === THEME_KEY && isThemePref(e.newValue)) apply(e.newValue); });
  }
  return () => listeners.delete(l);
}

type Sync = (p: ThemePref) => void;
let remote: Sync | null = null;
/** The auth layer registers how to save the choice in the signed-in account. */
export function setThemeRemote(fn: Sync | null) {
  remote = fn;
}

/** `fromAccount`: applying the value stored in the account – don't write it back. */
export function setThemePref(p: ThemePref, opts: { fromAccount?: boolean } = {}) {
  try {
    localStorage.setItem(THEME_KEY, p);
  } catch {}
  apply(p);
  if (!opts.fromAccount) remote?.(p);
}

export const useThemePref = () => useSyncExternalStore(subscribe, readPref, () => "light" as ThemePref);
export const useTheme = () => useSyncExternalStore(subscribe, () => resolve(readPref()), () => "light" as Theme);
