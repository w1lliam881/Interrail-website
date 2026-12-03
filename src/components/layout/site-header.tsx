"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, CircleUserRound, Menu, Search, Settings, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useAuth } from "@/features/auth/provider";
import { useSaved } from "@/features/saved/store";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { LanguageSwitch } from "./language-switch";
import { ImportBanner, SyncError } from "./account-status";
import { SearchPalette } from "./search-palette";

export function usePrimaryNav() {
  const { t } = useI18n();
  return [
    { href: "/", label: t.nav.home, match: (p: string) => p === "/" },
    { href: "/app/discover", label: t.nav.discover, match: (p: string) => p.startsWith("/app/discover") || p.startsWith("/app/place") },
    { href: "/app/journeys", label: t.nav.journeys, match: (p: string) => p.startsWith("/app/journeys") },
    { href: "/app/trips/new", label: t.nav.plan, match: (p: string) => p === "/app/trips/new" },
    { href: "/app/trips", label: t.nav.trips, match: (p: string) => p.startsWith("/app/trips") && p !== "/app/trips/new" },
    { href: "/app/map", label: t.nav.map, match: (p: string) => p.startsWith("/app/map") },
    { href: "/guide", label: t.nav.guide, match: (p: string) => p.startsWith("/guide") },
  ];
}

/**
 * Two-tier header used across the whole product.
 * Utility bar: tagline, search, saved places, language, account. Primary bar: wordmark, six sections, CTA.
 * `overlay`: transparent over the homepage hero until scrolled.
 */
export function SiteHeader({ overlay = false, app = false }: { overlay?: boolean; app?: boolean }) {
  const { t } = useI18n();
  const { user, enabled, ready } = useAuth();
  const saved = useSaved();
  const pathname = usePathname();
  overlay = overlay && pathname === "/";
  const [scrolled, setScrolled] = useState(!overlay);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const nav = usePrimaryNav();

  useEffect(() => {
    if (!overlay) return;
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [overlay]);
  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    const open = () => setSearchOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("otr-open-search", open);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("otr-open-search", open); };
  }, []);

  const clear = overlay && !scrolled;
  const util = cn("inline-flex items-center gap-1.5 text-xs transition-colors", clear ? "text-white/85 hover:text-white" : "text-ink hover:text-night");

  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-forest px-4 py-2 text-ivory focus:not-sr-only focus:fixed focus:left-4 focus:top-3">{t.a11y.skip}</a>
      <header className={cn("inset-x-0 top-0 z-40 transition-[background-color,border-color] duration-500", app && "lg:hidden", overlay ? "fixed" : "sticky", clear ? "border-b border-transparent bg-transparent" : "border-b border-line/70 bg-bg/90 backdrop-blur-md")}>
        {/* Utility bar */}
        <div className={cn("hidden border-b transition-colors md:block", clear ? "border-white/10" : "border-line")}>
          <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-8">
            <p className={cn("meta", clear ? "text-white/70" : "text-muted")}>{t.nav.tagline}</p>
            <div className="flex items-center gap-5">
              <button onClick={() => setSearchOpen(true)} className={util}>
                <Search className="size-3.5" aria-hidden /> {t.nav.search} <kbd className={cn("ml-1 rounded border px-1 font-mono text-[10px]", clear ? "border-white/30 text-white/70" : "border-line text-muted")}>⌘K</kbd>
              </button>
              <Link href="/app/saved" className={util}>
                <Bookmark className="size-3.5" aria-hidden /> {t.nav.saved}
                {saved.length > 0 && <span className="rounded-full bg-rail px-1.5 font-mono text-[10px] text-white">{saved.length}</span>}
              </Link>
              <LanguageSwitch light={clear} />
              <SyncError />
              {enabled && ready && (user ? (
                <Link href="/app/profile" className={util}><CircleUserRound className="size-3.5" aria-hidden /> {t.auth.account}</Link>
              ) : (
                <Link href="/login" className={util}><CircleUserRound className="size-3.5" aria-hidden /> {t.auth.guest}</Link>
              ))}
            </div>
          </div>
        </div>
        {/* Primary bar */}
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-8">
          <Logo light={clear} />
          <nav className="hidden items-center gap-1 lg:flex" aria-label={t.a11y.mainNav}>
            {nav.map((l) => {
              const active = l.match(pathname);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("relative px-3 py-2 text-[0.92rem] transition-colors", active ? (clear ? "text-white" : "text-night") : clear ? "text-white/80 hover:text-white" : "text-ink hover:text-night")}
                >
                  {l.label}
                  {active && <motion.span layoutId="nav-active" className="absolute inset-x-3 -bottom-[13px] h-0.5 bg-rail" />}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/app/trips/new" className="hidden rounded-full bg-rail px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-forest-dark sm:inline-flex">{t.nav.start}</Link>
            <button onClick={() => setSearchOpen(true)} className={cn("grid size-10 place-items-center rounded-full md:hidden", clear ? "text-white hover:bg-white/10" : "text-night hover:bg-surface")} aria-label={t.nav.search}><Search className="size-5" aria-hidden /></button>
            <button onClick={() => setMenuOpen(true)} className={cn("grid size-10 place-items-center rounded-full lg:hidden", clear ? "text-white hover:bg-white/10" : "text-night hover:bg-surface")} aria-label={t.nav.menu} aria-expanded={menuOpen}><Menu className="size-5" aria-hidden /></button>
          </div>
        </div>
        <ImportBanner />
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div className="fixed inset-0 z-[60] bg-bg lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex h-16 items-center justify-between px-4 sm:px-8">
              <Logo />
              <button onClick={() => setMenuOpen(false)} className="grid size-10 place-items-center rounded-full text-night hover:bg-surface" aria-label={t.a11y.close}><X className="size-5" aria-hidden /></button>
            </div>
            <nav className="px-6 pt-6" aria-label={t.a11y.mainNav}>
              <ol className="space-y-1">
                {nav.map((l, i) => (
                  <motion.li key={l.href} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i }}>
                    <Link href={l.href} className={cn("flex items-baseline gap-4 border-b border-line py-4 font-serif text-3xl", l.match(pathname) ? "text-signal" : "text-night")}>
                      <span className="meta w-6 text-muted">0{i + 1}</span>
                      {l.label}
                    </Link>
                  </motion.li>
                ))}
              </ol>
              <div className="mt-8 flex flex-wrap items-center gap-5 text-sm text-ink">
                <Link href="/app/saved" className="inline-flex items-center gap-2"><Bookmark className="size-4" aria-hidden /> {t.nav.saved} {saved.length > 0 && `(${saved.length})`}</Link>
                {enabled && ready && <Link href={user ? "/app/profile" : "/login"} className="inline-flex items-center gap-2"><CircleUserRound className="size-4" aria-hidden /> {user ? t.auth.account : t.auth.guest}</Link>}
                <Link href="/app/settings" className="inline-flex items-center gap-2"><Settings className="size-4" aria-hidden /> {t.shell.settings}</Link>
                <LanguageSwitch />
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
      <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
