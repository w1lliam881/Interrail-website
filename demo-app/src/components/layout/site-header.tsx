"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, Menu, Search, Stamp, Ticket, X } from "lucide-react";
import { useCopy } from "@/i18n/copy";
import { useDemo } from "@/features/demo/store";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Logo } from "./logo";
import { LanguageSwitch } from "./language-switch";
import { SearchPalette } from "./search-palette";
import { Notifications } from "./notifications";
import { DemoBadge } from "./demo-badge";
import { shellCopy } from "./shell-copy";

export function usePrimaryNav() {
  const c = useCopy(shellCopy);
  return [
    { href: "/", label: c.nav.home, match: (p: string) => p === "/" },
    { href: "/explore", label: c.nav.explore, match: (p: string) => /^\/(explore|destinations|gems|stories|journeys|place)/.test(p) },
    { href: "/plan", label: c.nav.plan, match: (p: string) => p.startsWith("/plan") },
    { href: "/trips", label: c.nav.trips, match: (p: string) => p.startsWith("/trips") },
    { href: "/hub", label: c.nav.hub, match: (p: string) => p.startsWith("/hub") },
    { href: "/community", label: c.nav.community, match: (p: string) => p.startsWith("/community") },
  ];
}

/**
 * Header used across the whole demo. Desktop: wordmark, the six sections, search, notifications, demo, profile.
 * `overlay`: transparent over the Home hero until scrolled. Mobile: compact bar + bottom navigation (AppShell).
 */
export function SiteHeader() {
  const c = useCopy(shellCopy);
  const pathname = usePathname();
  const overlay = pathname === "/";
  const savedCount = useDemo((s) => s.saved.length);
  const [scrolled, setScrolled] = useState(!overlay);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const nav = usePrimaryNav();

  useEffect(() => {
    if (!overlay) return setScrolled(true);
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
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const clear = overlay && !scrolled;
  const iconBtn = cn("grid size-10 place-items-center rounded-full transition-colors", clear ? "text-white hover:bg-white/15" : "text-night hover:bg-surface");

  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-night px-4 py-2 text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-3">{c.skip}</a>
      <header className={cn("inset-x-0 top-0 z-40 transition-[background-color,border-color] duration-500", overlay ? "fixed" : "sticky", clear ? "border-b border-transparent bg-transparent" : "border-b border-line bg-deep/92 backdrop-blur-md")}>
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Logo light={clear} />
            <DemoBadge light={clear} className="hidden sm:inline-flex" />
          </div>
          <nav className="hidden items-center gap-0.5 xl:flex" aria-label={c.mainNav}>
            {nav.map((l) => {
              const active = l.match(pathname);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("relative px-3 py-2 text-[0.92rem] transition-colors", active ? (clear ? "text-white" : "text-night") : clear ? "text-white/80 hover:text-white" : "text-ink/75 hover:text-night")}
                >
                  {l.label}
                  {active && <motion.span layoutId="nav-active" className="absolute inset-x-3 -bottom-[13px] h-0.5 bg-rail" />}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-0.5">
            <button onClick={() => setSearchOpen(true)} className={iconBtn} aria-label={c.search}><Search className="size-5" aria-hidden /></button>
            <Link href="/explore/wishlist" className={cn(iconBtn, "relative hidden sm:grid")} aria-label={`${c.saved} (${savedCount})`}>
              <Bookmark className="size-5" aria-hidden />
              {savedCount > 0 && <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-night px-1 font-mono text-[10px] leading-4 text-paper">{savedCount}</span>}
            </Link>
            <Link href="/hub" className={cn(iconBtn, "xl:hidden")} aria-label={c.nav.hub}><Ticket className="size-5" aria-hidden /></Link>
            <Notifications light={clear} />
            <LanguageSwitch light={clear} className="ml-1 hidden md:flex" />
            <Link href="/community/u/me" className="ml-2 hidden rounded-full sm:block" aria-label={c.profile}><Avatar userId="me" size={34} /></Link>
            <button onClick={() => setMenuOpen(true)} className={cn(iconBtn, "xl:hidden")} aria-label={c.menu} aria-expanded={menuOpen}><Menu className="size-5" aria-hidden /></button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div className="fixed inset-0 z-[60] overflow-y-auto bg-deep xl:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex h-16 items-center justify-between px-4 sm:px-6">
              <Logo />
              <button onClick={() => setMenuOpen(false)} className="grid size-10 place-items-center rounded-full text-night hover:bg-surface" aria-label={c.close}><X className="size-5" aria-hidden /></button>
            </div>
            <nav className="px-6 pb-10 pt-4" aria-label={c.mainNav}>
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
                <Link href="/explore/wishlist" className="inline-flex items-center gap-2"><Bookmark className="size-4" aria-hidden /> {c.saved} ({savedCount})</Link>
                <Link href="/trips/passport" className="inline-flex items-center gap-2"><Stamp className="size-4" aria-hidden /> {c.passport}</Link>
                <Link href="/community/u/me" className="inline-flex items-center gap-2"><Avatar userId="me" size={22} /> {c.profile}</Link>
                <LanguageSwitch />
                <DemoBadge />
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
      <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
