"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n, type Locale } from "@/i18n/provider";
import { useAuth } from "@/features/auth/provider";
import { getSupabase } from "@/lib/supabase/client";
import { Button, LinkButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ProfilePage() {
  const { t, locale, setLocale } = useI18n();
  const p = t.profile;
  const { user, ready, enabled, signOut } = useAuth();
  const router = useRouter();
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  if (!ready) return <div className="h-[60vh]" aria-busy="true" />;
  if (!enabled || !user)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-night">{t.sync.guestTitle}</h1>
        <p className="mt-3 text-ink/75">{enabled ? t.sync.guestBody : t.auth.notConfigured}</p>
        {enabled && <LinkButton href="/signup" variant="signal" className="mt-6">{t.auth.signup}</LinkButton>}
      </div>
    );

  const deleteAccount = async () => {
    setError("");
    const sb = getSupabase();
    const { error } = (await sb?.rpc("delete_own_account")) ?? { error: null };
    if (error) return setError(t.auth.errors.generic);
    await signOut();
    router.push("/");
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-8">
      <h1 className="border-b border-night pb-5 font-serif text-5xl text-night">{p.title}</h1>
      <dl className="divide-y divide-line">
        <div className="flex flex-wrap items-baseline justify-between gap-2 py-5">
          <dt className="meta text-muted">{p.signedInAs}</dt>
          <dd className="text-night">{user.email}</dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 py-5">
          <dt className="meta text-muted">{p.language}</dt>
          <dd className="flex gap-1">
            {(["sv", "en"] as Locale[]).map((l) => (
              <button key={l} onClick={() => setLocale(l)} aria-pressed={locale === l} className={cn("rounded-full px-3.5 py-1.5 text-sm", locale === l ? "bg-forest text-ivory" : "text-ink hover:bg-surface")}>
                {l === "sv" ? "Svenska" : "English"}
              </button>
            ))}
          </dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 py-5">
          <Link href="/update-password" className="text-night underline decoration-line underline-offset-4 hover:decoration-signal">{p.changePassword}</Link>
          <Button variant="secondary" size="sm" onClick={async () => { await signOut(); router.push("/"); }}>{p.signOut}</Button>
        </div>
      </dl>
      <section className="mt-12 border-t-2 border-signal/40 pt-6">
        <h2 className="font-serif text-2xl text-night">{p.deleteTitle}</h2>
        <p className="mt-2 text-sm text-ink/75">{p.deleteBody}</p>
        <label className="mt-4 block">
          <span className="meta text-muted">{p.deleteConfirm}</span>
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} className="mt-1.5 w-full max-w-xs rounded-lg border border-line bg-surface px-3.5 py-2.5 outline-none focus:border-signal" />
        </label>
        {error && <p role="alert" className="mt-2 text-sm text-signal">{error}</p>}
        <Button variant="signal" size="sm" className="mt-4" disabled={confirm !== p.deleteWord} onClick={deleteAccount}>{p.delete}</Button>
      </section>
    </div>
  );
}
