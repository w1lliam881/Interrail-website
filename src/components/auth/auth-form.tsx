"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { useI18n } from "@/i18n/provider";
import { loadSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Button } from "@/components/ui/button";

type Mode = "login" | "signup" | "reset" | "update";
const field = "mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-night outline-none transition-colors focus:border-night";

export function AuthForm({ mode }: { mode: Mode }) {
  const { t, locale } = useI18n();
  const a = t.auth;
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.get("error") === "link" ? a.linkError : "");
  const [notice, setNotice] = useState("");

  const title = mode === "login" ? a.loginTitle : mode === "signup" ? a.signupTitle : mode === "reset" ? a.forgot : a.newPassword;
  const body = mode === "login" ? a.loginBody : mode === "signup" ? a.signupBody : "";

  const mapError = (msg: string) =>
    /invalid login credentials/i.test(msg) ? a.errors.invalid : /rate|too many/i.test(msg) ? a.errors.rate : a.errors.generic;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    if (mode !== "update" && !z.string().email().safeParse(email).success) return setError(a.errors.email);
    if ((mode === "signup" || mode === "update" || mode === "login") && password.length < (mode === "login" ? 1 : 8))
      return setError(a.errors.password);
    const sb = await loadSupabase();
    if (!sb) return;
    setBusy(true);
    const origin = window.location.origin;
    try {
      if (mode === "login") {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) return setError(mapError(error.message));
        router.push("/app");
      } else if (mode === "signup") {
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: { data: { locale }, emailRedirectTo: `${origin}/auth/callback?next=/app` },
        });
        if (error) return setError(mapError(error.message));
        if (data.session) router.push("/app");
        else setNotice(a.checkEmail);
      } else if (mode === "reset") {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=/update-password` });
        if (error) return setError(mapError(error.message));
        setNotice(a.resetSent);
      } else {
        const { error } = await sb.auth.updateUser({ password });
        if (error) return setError(mapError(error.message));
        setNotice(a.passwordSaved);
        setTimeout(() => router.push("/app"), 1200);
      }
    } catch {
      setError(a.errors.generic);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="font-serif text-4xl leading-tight text-night">{title}</h1>
      {body && <p className="mt-3 text-ink/75">{body}</p>}
      {!isSupabaseConfigured ? (
        <div className="mt-8 border-l-2 border-signal pl-4 text-sm text-ink/80">
          <p>{a.notConfigured}</p>
          <Link href="/app" className="mt-3 inline-block font-medium text-night underline decoration-signal underline-offset-4">{t.nav.openApp}</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
          {mode !== "update" && (
            <label className="block">
              <span className="meta text-muted">{a.email}</span>
              <input type="email" autoComplete="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
          )}
          {mode !== "reset" && (
            <label className="block">
              <span className="meta text-muted">{mode === "update" ? a.newPassword : a.password}</span>
              <input
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                className={field}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={mode === "login" ? undefined : 8}
                required
              />
              {mode !== "login" && <span className="mt-1 block text-xs text-muted">{a.passwordHint}</span>}
            </label>
          )}
          {error && <p role="alert" className="text-sm text-signal">{error}</p>}
          {notice && <p role="status" className="border-l-2 border-sage pl-3 text-sm text-ink">{notice}</p>}
          <Button type="submit" variant="signal" size="lg" className="w-full" disabled={busy}>
            {mode === "login" ? a.login : mode === "signup" ? a.signup : mode === "reset" ? a.sendReset : a.savePassword}
          </Button>
        </form>
      )}
      <div className="mt-8 space-y-2 text-sm">
        {mode === "login" && (
          <>
            <Link href="/signup" className="block text-night underline decoration-line underline-offset-4 hover:decoration-signal">{a.toSignup}</Link>
            <Link href="/reset-password" className="block text-muted hover:text-night">{a.forgot}</Link>
          </>
        )}
        {(mode === "signup" || mode === "reset") && (
          <Link href="/login" className="block text-night underline decoration-line underline-offset-4 hover:decoration-signal">{a.toLogin}</Link>
        )}
      </div>
    </div>
  );
}
