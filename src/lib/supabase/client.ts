"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./config";

let client: SupabaseClient | null = null;
let loading: Promise<SupabaseClient | null> | null = null;

/** Lazily loads the browser client (keeps it out of the initial bundle). Null when Supabase isn't configured. */
export function loadSupabase(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured) return Promise.resolve(null);
  loading ??= import("@supabase/ssr").then(({ createBrowserClient }) => (client = createBrowserClient(supabaseUrl, supabaseAnonKey)));
  return loading;
}

/** Already-loaded client (sync), or null. */
export function getSupabase(): SupabaseClient | null {
  return client;
}
