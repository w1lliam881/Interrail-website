"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, loadSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { setTripBackend } from "@/features/trips/store";
import { setSavedUser } from "@/features/saved/store";
import { useI18n, type Locale } from "@/i18n/provider";
import { isThemePref, setThemePref, setThemeRemote } from "@/features/theme/store";

type AuthCtx = { user: User | null; ready: boolean; enabled: boolean; signOut: () => Promise<void> };
const Ctx = createContext<AuthCtx>({ user: null, ready: false, enabled: false, signOut: async () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!isSupabaseConfigured);
  const { locale, setLocale } = useI18n();
  const profileLoaded = useRef<string | null>(null);

  useEffect(() => {
    let unsub = () => {};
    let cancelled = false;
    loadSupabase().then((sb) => {
    if (cancelled) return;
    if (!sb) {
      setTripBackend(null);
      return;
    }
    let current: string | null | undefined;
    const apply = (u: User | null) => {
      setUser(u);
      setReady(true);
      const id = u?.id ?? null;
      if (id !== current) {
        current = id;
        setTripBackend(id);
        setSavedUser(id);
      }
    };
    sb.auth.getUser().then(({ data }) => apply(data.user));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => apply(session?.user ?? null));
    unsub = () => sub.subscription.unsubscribe();
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  // Load the saved language once per sign-in, then keep the profile in sync with changes.
  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !user) return;
    if (profileLoaded.current !== user.id) {
      profileLoaded.current = user.id;
      sb.from("profiles").select("locale").eq("id", user.id).maybeSingle().then(({ data }) => {
        if (data?.locale === "sv" || data?.locale === "en") setLocale(data.locale as Locale);
      });
      return;
    }
    sb.from("profiles").update({ locale }).eq("id", user.id).then(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, locale]);

  // Theme: the account's saved choice wins on sign-in; later changes are saved to the account (no extra table needed).
  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !user) {
      setThemeRemote(null);
      return;
    }
    const saved = user.user_metadata?.theme;
    if (isThemePref(saved)) setThemePref(saved, { fromAccount: true });
    setThemeRemote((p) => { sb.auth.updateUser({ data: { theme: p } }).then(() => {}); });
    return () => setThemeRemote(null);
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const signOut = async () => {
    await getSupabase()?.auth.signOut();
  };

  return <Ctx.Provider value={{ user, ready, enabled: isSupabaseConfigured, signOut }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
