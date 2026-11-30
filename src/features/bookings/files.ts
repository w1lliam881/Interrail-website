"use client";

/** Private document storage (Supabase "documents" bucket). Files live under <user_id>/<trip_id>/. */
import { loadSupabase } from "@/lib/supabase/client";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic"];

export async function uploadDocument(tripId: string, file: File): Promise<{ path: string; name: string }> {
  if (file.size > MAX_FILE_BYTES) throw new Error("too_large");
  if (!ACCEPTED.includes(file.type)) throw new Error("type");
  const sb = await loadSupabase();
  if (!sb) throw new Error("no_storage");
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new Error("no_user");
  const safe = file.name.normalize("NFKD").replace(/[^\w.\-]+/g, "_").slice(-120);
  const path = `${data.user.id}/${tripId}/${crypto.randomUUID()}-${safe}`;
  const { error } = await sb.storage.from("documents").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return { path, name: safe };
}

/** Short-lived link (60 s) so private files are never publicly reachable. */
export async function openDocument(path: string) {
  const sb = await loadSupabase();
  if (!sb) return;
  const { data, error } = await sb.storage.from("documents").createSignedUrl(path, 60);
  if (!error && data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener,noreferrer");
}

export async function deleteDocument(path: string) {
  const sb = await loadSupabase();
  if (sb && path) await sb.storage.from("documents").remove([path]);
}
