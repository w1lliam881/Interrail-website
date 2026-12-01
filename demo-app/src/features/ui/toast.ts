"use client";

import { useSyncExternalStore } from "react";

export type Toast = { id: number; message: string; actionLabel?: string; action?: () => void };

let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Shows a single short message, optionally with an action (e.g. "Undo"). */
export function toast(message: string, opts: { actionLabel?: string; action?: () => void; duration?: number } = {}) {
  clearTimeout(timer);
  current = { id: Date.now(), message, actionLabel: opts.actionLabel, action: opts.action };
  emit();
  timer = setTimeout(dismissToast, opts.duration ?? 6000);
}

export function dismissToast() {
  clearTimeout(timer);
  current = null;
  emit();
}

export function useToast() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => current,
    () => null,
  );
}
