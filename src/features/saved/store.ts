"use client";

/**
 * Saved destinations ("wishlist"). Stored in this browser; for signed-in users also in
 * profiles.preferences.saved (existing column – no migration needed).
 */
import { useSyncExternalStore } from "react";
import { loadSupabase } from "@/lib/supabase/client";

const KEY = "otr.saved.v1";
const EMPTY: string[] = [];
let ids: string[] | null = null;
let userId: string | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function read(): string[] {
  if (ids) return ids;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    ids = Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    ids = [];
  }
  return ids;
}

async function pushRemote() {
  if (!userId) return;
  const sb = await loadSupabase();
  if (!sb) return;
  const { data } = await sb.from("profiles").select("preferences").eq("id", userId).maybeSingle();
  const prefs = (data?.preferences as Record<string, unknown>) ?? {};
  await sb.from("profiles").update({ preferences: { ...prefs, saved: read() } }).eq("id", userId);
}

function write(next: string[]) {
  ids = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  emit();
  pushRemote().catch(() => {});
}

export function toggleSaved(id: string) {
  const cur = read();
  write(cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur]);
}

/** Called on sign-in/out: merges the account's saved places with this browser's. */
export async function setSavedUser(id: string | null) {
  userId = id;
  if (!id) return;
  const sb = await loadSupabase();
  if (!sb) return;
  const { data } = await sb.from("profiles").select("preferences").eq("id", id).maybeSingle();
  const remote = (data?.preferences as { saved?: unknown })?.saved;
  const merged = [...new Set([...read(), ...(Array.isArray(remote) ? remote.filter((x) => typeof x === "string") : [])])];
  write(merged);
}

export function useSaved(): string[] {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    read,
    () => EMPTY,
  );
}
