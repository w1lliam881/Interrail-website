"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bookmark, ChevronDown, CircleUserRound, Menu, Search, Settings, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useAuth } from "@/features/auth/provider";
import { useSaved } from "@/features/saved/store";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { LanguageSwitch } from "./language-switch";
import { ImportBanner, SyncError } from "./account-status";
import { SearchPalette } from "./search-palette";

type NavLink = { href: string; title: string; body: string; match: (p: string) => boolean };
type NavItem = { id: string; label: string } & ({ links: NavLink[] } | { href: string; match: (p: string) => boolean });

/** Three choices, no more: two of them open a short sub-menu. The logo leads home. */
export function usePrimaryNav(): NavItem[] {
  const { t } = useI18n();
  const m = t.menu;
  return [
    { id: "explore", label: m.explore, links: [
      { href: "/app/discover", ...m.items.discover, match: (p) => p.startsWith("/app/discover") || p.startsWith("/app/place") },
      { href: "/app/journeys", ...m.items.journeys, match: (p) => p.startsWith("/app/journeys") },
      { href: "/app/map", ...m.items.map, match: (p) => p.startsWith("/app/map") },
    ] },
    { id: "plan", label: m.plan, links: [
      { href: "/app/trips/new", ...m.items.newTrip, match: (p) => p === "/app/trips/new" },
      { href: "/app/trips", ...m.items.trips, match: (p) => p.startsWith("/app/trips") && p !== "/app/trips/new" },
    ] },
    { id: "guide", label: m.guide, href: "/guide", match: (p) => p.startsWith("/guide") },
  ];
}

const isActive = (item: NavItem, pathname: string) => ("links" in item ? item.links.some((l) => l.match(pathname)) : item.match(pathname));

/**
 * The one header used across the whole product – homepage, planner, trips and guide alike.
 * Utility bar: tagline, search, saved places, language, settings, account – it scrolls away.
 * Primary bar: wordmark, sections, CTA – the only part that stays, 4rem tall, which sticky maps and sub-navs count on.
 * `overlay`: transparent over the homepage hero until scrolled; the utility bar then folds away.
 */
export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const { t } = useI18n();
  const { user, enabled, ready } = useAuth();
  const saved = useSaved();
  const pathname = usePathname();
  overlay = overlay && pathname === "/";
  const [scrolled, setScrolled] = useState(!overlay);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  const nav = usePrimaryNav();
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!overlay) return;
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [overlay]);
  useEffect(() => { setMenuOpen(false); setOpenGroup(null); }, [pathname]);
  // The phone menu opens with the current section unfolded.
  useEffect(() => { if (menuOpen) setMobileGroup(nav.find((n) => "links" in n && isActive(n, pathname))?.id ?? null); }, [menuOpen]);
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
  // Account: sign-in when accounts are on, otherwise the local profile (trips kept in this browser).
  const account = !enabled ? { href: "/app/profile", label: t.shell.profile } : ready ? (user ? { href: "/app/profile", label: t.auth.account } : { href: "/login", label: t.auth.guest }) : null;
  const util = cn("inline-flex items-center gap-1.5 text-xs transition-colors", clear ? "text-white/85 hover:text-white" : "text-ink hover:text-night");

  const utilityBar = (
    <div className={cn("hidden border-b transition-colors md:block", clear ? "border-white/10" : "border-line")}>
      <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-8">
        <p className={cn("meta", clear ? "text-white/70" : "text-muted")}>{t.nav.tagline}</p>
        <div className="flex items-center gap-5">
          <button onClick={() => setSearchOpen(true)} className={util}>
            <Search className="size-3.5" aria-hidden /> {t.nav.search} <kbd className={cn("ml-1 rounded border px-1 font-mono text-[10px]", clear ? "border-white/30 text-white/70" : "border-line text-muted")}>⌘K</kbd>
          </button>
          <Link href="/app/saved" className={util}>
            <Bookmark className="size-3.5" aria-hidden /> {t.nav.saved}
            {saved.length > 0 && <span className="rounded-full bg-rail px-1.5 font-mono text-[10px] text-ivory">{saved.length}</span>}
          </Link>
          <LanguageSwitch light={clear} />
          <SyncError />
          <Link href="/app/settings" className={util}><Settings className="size-3.5" aria-hidden /> {t.shell.settings}</Link>
          {account && <Link href={account.href} className={util}><CircleUserRound className="size-3.5" aria-hidden /> {account.label}</Link>}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-forest px-4 py-2 text-ivory focus:not-sr-only focus:fixed focus:left-4 focus:top-3">{t.a11y.skip}</a>
      {/* In the page flow the utility bar simply scrolls away; only the primary bar is sticky. */}
      {!overlay && <div className="bg-bg">{utilityBar}</div>}
      <header className={cn("inset-x-0 top-0 z-40 transition-[background-color,border-color] duration-500", overlay ? "fixed" : "sticky", clear ? "border-b border-transparent bg-transparent" : "border-b border-line/70 bg-bg/90 backdrop-blur-md")}>
        {overlay && (
          <div className={cn("grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none", scrolled ? "grid-rows-[0fr]" : "grid-rows-[1fr]")} inert={scrolled || undefined}>
            <div className="overflow-hidden">{utilityBar}</div>
          </div>
        )}
        {/* Primary bar */}
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-8">
          <Logo light={clear} />
          <nav className="hidden items-center gap-1 lg:flex" aria-label={t.a11y.mainNav}>
            {nav.map((item) => {
              const active = isActive(item, pathname);
              const tone = active ? (clear ? "text-white" : "text-night") : clear ? "text-white/80 hover:text-white" : "text-ink hover:text-night";
              const bar = active && <motion.span layoutId="nav-active" className="absolute inset-x-3 -bottom-[13px] h-0.5 bg-rail" />;
              return "links" in item ? (
                <NavDropdown key={item.id} item={item} open={openGroup === item.id} onOpen={() => setOpenGroup(item.id)} onClose={() => setOpenGroup((g) => (g === item.id ? null : g))}
                  pathname={pathname} buttonClass={cn("relative inline-flex items-center gap-1 px-3 py-2 text-[0.92rem] transition-colors", tone)} reduce={!!reduce}>
                  {bar}
                </NavDropdown>
              ) : (
                <Link key={item.id} href={item.href} aria-current={active ? "page" : undefined} className={cn("relative px-3 py-2 text-[0.92rem] transition-colors", tone)}>
                  {item.label}
                  {bar}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/app/trips/new" className="hidden rounded-full bg-rail px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-forest-dark sm:inline-flex">{t.nav.start}</Link>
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
              <ol>
                {nav.map((item, i) => {
                  const active = isActive(item, pathname);
                  const head = cn("flex w-full items-baseline gap-4 py-4 text-left font-serif text-3xl", active ? "text-signal" : "text-night");
                  const no = <span className="meta w-6 text-muted">0{i + 1}</span>;
                  if (!("links" in item)) {
                    return (
                      <motion.li key={item.id} className="border-b border-line" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i }}>
                        <Link href={item.href} aria-current={active ? "page" : undefined} className={head}>{no}{item.label}</Link>
                      </motion.li>
                    );
                  }
                  const open = mobileGroup === item.id;
                  return (
                    <motion.li key={item.id} className="border-b border-line" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i }}>
                      <button type="button" className={head} aria-expanded={open} aria-controls={`m-menu-${item.id}`} onClick={() => setMobileGroup(open ? null : item.id)}>
                        {no}{item.label}
                        <ChevronDown className={cn("ml-auto size-5 self-center text-muted transition-transform", open && "rotate-180")} aria-hidden />
                      </button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.ul id={`m-menu-${item.id}`} className="overflow-hidden" initial={reduce ? false : { height: 0 }} animate={{ height: "auto" }} exit={reduce ? undefined : { height: 0 }} transition={{ duration: 0.25 }}>
                            {item.links.map((l) => (
                              <li key={l.href}>
                                <Link href={l.href} aria-current={l.match(pathname) ? "page" : undefined} className="block py-2.5 pl-10">
                                  <span className={cn("block text-lg", l.match(pathname) ? "text-signal" : "text-night")}>{l.title}</span>
                                  <span className="block text-sm text-muted">{l.body}</span>
                                </Link>
                              </li>
                            ))}
                            <li className="h-3" aria-hidden />
                          </motion.ul>
                        )}
                      </AnimatePresence>
                    </motion.li>
                  );
                })}
              </ol>
              <div className="mt-8 flex flex-wrap items-center gap-5 text-sm text-ink">
                <Link href="/app/saved" className="inline-flex items-center gap-2"><Bookmark className="size-4" aria-hidden /> {t.nav.saved} {saved.length > 0 && `(${saved.length})`}</Link>
                {account && <Link href={account.href} className="inline-flex items-center gap-2"><CircleUserRound className="size-4" aria-hidden /> {account.label}</Link>}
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

/**
 * A sub-menu in the desktop header: a disclosure button and a short list of links, each with one line of context.
 * Opens on click, and on hover with a mouse; closes on Escape, on a click outside, or when focus leaves it.
 */
function NavDropdown({ item, open, onOpen, onClose, pathname, buttonClass, reduce, children }: {
  item: Extract<NavItem, { links: NavLink[] }>;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  pathname: string;
  buttonClass: string;
  reduce: boolean;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { onClose(); button.current?.focus(); } };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open, onClose]);
  const id = `menu-${item.id}`;
  return (
    <div ref={ref} className="relative"
      onPointerEnter={(e) => e.pointerType === "mouse" && onOpen()}
      onPointerLeave={(e) => e.pointerType === "mouse" && onClose()}
      onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget as Node)) onClose(); }}>
      <button ref={button} type="button" className={buttonClass} aria-expanded={open} aria-controls={id} onClick={(e) => {
        // A mouse has already opened it by hovering – a click then keeps it open; keyboard and touch toggle.
        if ((e.nativeEvent as PointerEvent).pointerType === "mouse") onOpen();
        else if (open) onClose();
        else onOpen();
      }}>
        {item.label}
        <ChevronDown className={cn("size-3.5 opacity-70 transition-transform", open && "rotate-180")} aria-hidden />
        {children}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div id={id} className="absolute -left-2 top-full z-50 w-[23rem] pt-3"
            initial={reduce ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }} transition={{ duration: 0.16 }}>
            <ul className="rounded-lg border border-line bg-surface p-2 shadow-lift">
              {item.links.map((l, i) => {
                const active = l.match(pathname);
                return (
                  <li key={l.href}>
                    <Link href={l.href} aria-current={active ? "page" : undefined} onClick={onClose}
                      className="group flex gap-3 rounded-md px-3 py-3 transition-colors hover:bg-paper focus-visible:bg-paper">
                      <span className="meta mt-1 w-5 shrink-0 text-muted">0{i + 1}</span>
                      <span>
                        <span className={cn("block font-serif text-lg leading-snug", active ? "text-signal" : "text-night")}>{l.title}</span>
                        <span className="block text-sm text-muted">{l.body}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
