"use client";

import Link from "next/link";
import { ArrowRight, Check, Languages, Palette, UserRound } from "lucide-react";
import { useI18n, type Locale } from "@/i18n/provider";
import { useAuth } from "@/features/auth/provider";
import { setThemePref, themePrefs, useThemePref, type ThemePref } from "@/features/theme/store";
import { cn } from "@/lib/utils";

/** Fixed colours for the previews – each card always shows its own theme, whatever is active. */
const preview: Record<"light" | "dark", { page: string; card: string; text: string; accent: string; line: string }> = {
  light: { page: "#d8cbb5", card: "#e9e0d2", text: "#2b2620", accent: "#29483c", line: "#c6b69c" },
  dark: { page: "#1b2922", card: "#25362d", text: "#f1e7d6", accent: "#3d6d56", line: "#3f5348" },
};

function Mock({ mode }: { mode: "light" | "dark" }) {
  const c = preview[mode];
  return (
    <span className="flex h-full w-full gap-1.5 p-2.5" style={{ background: c.page }} aria-hidden>
      <span className="w-1/4 rounded-lg" style={{ background: c.card }} />
      <span className="flex flex-1 flex-col gap-1.5">
        <span className="h-1/3 rounded-lg" style={{ background: `linear-gradient(120deg, ${c.accent}, #b87559)` }} />
        <span className="flex flex-1 gap-1.5">
          <span className="flex flex-1 flex-col gap-1 rounded-lg p-1.5" style={{ background: c.card }}>
            <span className="h-1 w-3/4 rounded-full" style={{ background: c.text }} />
            <span className="h-1 w-1/2 rounded-full" style={{ background: c.line }} />
          </span>
          <span className="flex-1 rounded-lg" style={{ background: c.card }} />
        </span>
      </span>
    </span>
  );
}

export default function SettingsPage() {
  const { t, locale, setLocale } = useI18n();
  const s = t.settings;
  const pref = useThemePref();
  const { user } = useAuth();
  const card = "rounded-[24px] bg-paper p-5 shadow-soft sm:p-7";
  const choose = (p: ThemePref) => setThemePref(p);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-8">
      <h1 className="font-serif text-4xl text-night sm:text-5xl">{s.title}</h1>
      <div className="mt-8 grid gap-6 md:grid-cols-[13rem_1fr]">
        <nav className="flex gap-2 overflow-x-auto md:flex-col" aria-label={s.title}>
          {([["appearance", Palette], ["language", Languages], ["profile", UserRound]] as const).map(([k, Icon]) => (
            <a key={k} href={`#${k}`} className={cn("inline-flex shrink-0 items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm", k === "appearance" ? "bg-paper font-medium text-night shadow-soft" : "text-ink hover:bg-paper")}>
              <Icon className="size-4 text-leaf" aria-hidden /> {s.sections[k]}
            </a>
          ))}
        </nav>

        <div className="space-y-6">
          <section id="appearance" className={card} aria-labelledby="appearance-h">
            <h2 id="appearance-h" className="font-serif text-2xl text-night">{s.appearance}</h2>
            <p className="mt-1 text-sm text-muted">{s.appearanceBody}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-3" role="radiogroup" aria-labelledby="appearance-h">
              {themePrefs.map((p) => {
                const on = pref === p;
                return (
                  <button key={p} type="button" role="radio" aria-checked={on} onClick={() => choose(p)}
                    className={cn("group relative overflow-hidden rounded-[20px] border-2 bg-surface text-left transition-colors", on ? "border-forest shadow-soft" : "border-transparent hover:border-forest/50")}>
                    <span className="block aspect-[16/10] overflow-hidden">
                      {p === "auto" ? (
                        <span className="flex h-full"><span className="w-1/2 overflow-hidden"><Mock mode="light" /></span><span className="w-1/2 overflow-hidden"><Mock mode="dark" /></span></span>
                      ) : <Mock mode={p} />}
                    </span>
                    <span className="flex items-start justify-between gap-2 p-3.5">
                      <span>
                        <span className="block text-sm font-medium text-night">{s.themes[p]}</span>
                        <span className="block text-xs text-muted">{s.themeHints[p]}</span>
                      </span>
                      <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", on ? "border-forest bg-forest text-ivory" : "border-line")} aria-hidden>{on && <Check className="size-3" />}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <label className="mt-6 flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-surface px-4 py-3 text-sm text-night">
              {s.followSystem}
              <button type="button" role="switch" aria-checked={pref === "auto"} onClick={() => choose(pref === "auto" ? "light" : "auto")}
                className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", pref === "auto" ? "bg-forest" : "bg-line")}>
                <span className={cn("absolute left-0.5 top-0.5 size-5 rounded-full bg-ivory shadow transition-transform", pref === "auto" ? "translate-x-5" : "translate-x-0")} />
              </button>
            </label>
            <p className="mt-3 text-xs text-muted">{user ? s.savedAccount : s.savedLocal}</p>
          </section>

          <section id="language" className={card} aria-labelledby="language-h">
            <h2 id="language-h" className="font-serif text-2xl text-night">{s.language}</h2>
            <p className="mt-1 text-sm text-muted">{s.languageBody}</p>
            <div className="mt-4 inline-flex rounded-full border border-line bg-surface p-1" role="group" aria-labelledby="language-h">
              {(["sv", "en"] as Locale[]).map((l) => (
                <button key={l} type="button" aria-pressed={locale === l} onClick={() => setLocale(l)}
                  className={cn("rounded-full px-5 py-2 text-sm transition-colors", locale === l ? "bg-forest text-ivory" : "text-ink hover:text-night")}>
                  {l === "sv" ? "Svenska" : "English"}
                </button>
              ))}
            </div>
          </section>

          <section id="profile" className={card} aria-labelledby="profile-h">
            <h2 id="profile-h" className="font-serif text-2xl text-night">{s.sections.profile}</h2>
            <p className="mt-1 text-sm text-muted">{s.profileBody}</p>
            <Link href="/app/profile" className="mt-4 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-medium text-ivory hover:bg-forest-dark">{s.openProfile} <ArrowRight className="size-4" aria-hidden /></Link>
          </section>
        </div>
      </div>
    </div>
  );
}
